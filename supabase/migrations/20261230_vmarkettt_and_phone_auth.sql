-- Migration: Rebrand Kartiq -> VMarkettt + support Phone-only SMS OTP signups in public.profiles

-- 1. Allow phone-only users (email can be NULL when signing in via Phone SMS OTP)
alter table public.profiles alter column email drop not null;
alter table public.profiles alter column name set default 'VMarkettt Member';
create unique index if not exists idx_profiles_phone_unique
  on public.profiles (phone)
  where phone <> '';

-- 2. Update product seller names & default
alter table public.products alter column seller_name set default 'VMarkettt Official';
update public.products
set seller_name = replace(seller_name, 'Kartiq', 'VMarkettt')
where seller_name like '%Kartiq%';

-- 3. Update handle_new_user() trigger to support BOTH Email and Phone-only Supabase Auth users
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_colors text[] := array['#154237', '#7A1E34', '#26594B', '#8E2840', '#1E3A5F', '#7C5318'];
  v_idx integer;
  v_name text;
  v_phone text;
  v_email text;
begin
  v_email := nullif(lower(trim(coalesce(new.email, ''))), '');
  v_phone := coalesce(nullif(trim(coalesce(new.phone, '')), ''), coalesce(new.raw_user_meta_data ->> 'phone', ''));
  v_idx := (abs(hashtext(coalesce(v_email, v_phone, new.id::text))) % array_length(v_colors, 1)) + 1;
  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'name', '')), '');
  if v_name is null then
    if v_email is not null then
      v_name := split_part(v_email, '@', 1);
    elsif v_phone <> '' then
      v_name := v_phone;
    else
      v_name := 'VMarkettt Member';
    end if;
  end if;

  insert into public.profiles (id, name, email, phone, avatar_color)
  values (new.id, v_name, v_email, v_phone, v_colors[v_idx])
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 4. Update order_number prefix KRT- -> VMT- inside place_order()
create or replace function public.place_order(
  p_shipping_address jsonb,
  p_payment_method text default 'UPI',
  p_delivery_method text default 'standard',
  p_coupon_code text default '',
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_delivery text := case when p_delivery_method = 'express' then 'express' else 'standard' end;
  v_payment_method text := nullif(trim(coalesce(p_payment_method, 'UPI')), '');
  v_payment_status text;
  v_coupon_code text := upper(trim(coalesce(p_coupon_code, '')));
  v_applied_coupon text := '';
  v_coupon public.coupons%rowtype;
  v_items jsonb;
  v_item jsonb;
  v_prod public.products%rowtype;
  v_qty integer;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_shipping integer := 0;
  v_tax integer := 0;
  v_total integer := 0;
  v_order_number text;
  v_order public.orders%rowtype;
  v_verified_items jsonb := '[]'::jsonb;
  v_img text;
  v_order_items_json jsonb;
begin
  if v_user_id is null then
    raise exception 'Please sign in before placing an order.';
  end if;

  if coalesce(trim(p_shipping_address ->> 'fullName'), '') = ''
     or coalesce(trim(p_shipping_address ->> 'phone'), '') = ''
     or coalesce(trim(p_shipping_address ->> 'street'), '') = ''
     or coalesce(trim(p_shipping_address ->> 'city'), '') = ''
     or coalesce(trim(p_shipping_address ->> 'pincode'), '') = '' then
    raise exception 'Please complete all required delivery address fields.';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;

  if p_items is not null and jsonb_typeof(p_items) = 'array' and jsonb_array_length(p_items) > 0 then
    v_items := p_items;
  else
    select coalesce(jsonb_agg(jsonb_build_object(
      'product_id', c.product_id,
      'color', c.color,
      'size', c.size,
      'quantity', c.quantity
    )), '[]'::jsonb)
    into v_items
    from public.cart_items c
    where c.user_id = v_user_id;
  end if;

  if jsonb_array_length(v_items) = 0 then
    raise exception 'Your shopping cart is empty.';
  end if;

  for v_item in select * from jsonb_array_elements(v_items)
  loop
    v_qty := greatest(1, least(20, coalesce((v_item ->> 'quantity')::integer, 1)));

    select * into v_prod
    from public.products
    where id = (v_item ->> 'product_id')::bigint and active = true
    for update;

    if not found then
      raise exception 'A product in your cart is no longer available.';
    end if;

    if v_prod.stock < v_qty then
      raise exception 'Only % left in stock for "%".', v_prod.stock, v_prod.title;
    end if;

    v_img := coalesce(v_prod.images ->> 0, '/images/shoe-mint.jpg');
    v_subtotal := v_subtotal + (v_prod.price * v_qty);

    v_verified_items := v_verified_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_prod.id,
      'title', v_prod.title,
      'brand', v_prod.brand,
      'image', v_img,
      'color', coalesce(v_item ->> 'color', ''),
      'size', coalesce(v_item ->> 'size', ''),
      'unit_price', v_prod.price,
      'quantity', v_qty
    ));
  end loop;

  if v_coupon_code <> '' then
    select * into v_coupon
    from public.coupons
    where code = v_coupon_code and active = true;

    if found and v_subtotal >= v_coupon.min_order then
      if v_coupon.discount_type = 'percent' then
        v_discount := round((v_subtotal * v_coupon.value)::numeric / 100)::integer;
      else
        v_discount := v_coupon.value;
      end if;
      if v_coupon.max_discount is not null then
        v_discount := least(v_discount, v_coupon.max_discount);
      end if;
      v_discount := least(v_discount, v_subtotal);
      v_applied_coupon := v_coupon.code;
    end if;
  end if;

  v_shipping := case when v_delivery = 'express' then 149 when v_subtotal >= 999 then 0 else 79 end;
  v_tax := round(((v_subtotal - v_discount)::numeric) * 0.05)::integer;
  v_total := greatest(0, v_subtotal - v_discount + v_shipping);
  v_payment_method := coalesce(v_payment_method, 'UPI');
  v_payment_status := case when v_payment_method = 'COD' then 'Cash on Delivery' else 'Paid' end;

  loop
    v_order_number := 'VMT-' || floor(100000 + random() * 900000)::integer::text;
    exit when not exists (select 1 from public.orders where order_number = v_order_number);
  end loop;

  insert into public.orders (
    order_number, user_id, customer_name, customer_email, customer_phone,
    status, subtotal, discount, shipping, tax, total,
    coupon_code, payment_method, payment_status, delivery_method, shipping_address
  ) values (
    v_order_number,
    v_user_id,
    coalesce(nullif(trim(p_shipping_address ->> 'fullName'), ''), v_profile.name, ''),
    coalesce(v_profile.email, ''),
    coalesce(nullif(trim(p_shipping_address ->> 'phone'), ''), v_profile.phone, ''),
    'Order Placed',
    v_subtotal,
    v_discount,
    v_shipping,
    v_tax,
    v_total,
    v_applied_coupon,
    v_payment_method,
    v_payment_status,
    v_delivery,
    p_shipping_address
  )
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(v_verified_items)
  loop
    insert into public.order_items (
      order_id, product_id, title, image, brand, color, size, unit_price, quantity
    ) values (
      v_order.id,
      (v_item ->> 'product_id')::bigint,
      v_item ->> 'title',
      v_item ->> 'image',
      v_item ->> 'brand',
      v_item ->> 'color',
      v_item ->> 'size',
      (v_item ->> 'unit_price')::integer,
      (v_item ->> 'quantity')::integer
    );

    update public.products
    set stock = greatest(0, stock - (v_item ->> 'quantity')::integer)
    where id = (v_item ->> 'product_id')::bigint;
  end loop;

  update public.profiles
  set address = p_shipping_address,
      phone = coalesce(nullif(trim(p_shipping_address ->> 'phone'), ''), phone)
  where id = v_user_id;

  delete from public.cart_items where user_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', oi.id,
    'productId', oi.product_id,
    'title', oi.title,
    'image', oi.image,
    'brand', oi.brand,
    'color', oi.color,
    'size', oi.size,
    'unitPrice', oi.unit_price,
    'quantity', oi.quantity
  )), '[]'::jsonb)
  into v_order_items_json
  from public.order_items oi
  where oi.order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'orderNumber', v_order.order_number,
    'userId', v_order.user_id,
    'status', v_order.status,
    'subtotal', v_order.subtotal,
    'discount', v_order.discount,
    'shipping', v_order.shipping,
    'tax', v_order.tax,
    'total', v_order.total,
    'couponCode', v_order.coupon_code,
    'paymentMethod', v_order.payment_method,
    'paymentStatus', v_order.payment_status,
    'deliveryMethod', v_order.delivery_method,
    'shippingAddress', v_order.shipping_address,
    'createdAt', v_order.created_at,
    'updatedAt', v_order.updated_at,
    'items', v_order_items_json
  );
end;
$$;
