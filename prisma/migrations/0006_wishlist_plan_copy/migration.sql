UPDATE SubscriptionPlan SET description = CASE code
  WHEN 'FREE' THEN 'Create one gift wishlist.'
  WHEN 'PREMIUM' THEN 'Create up to three gift wishlists.'
  WHEN 'PRO' THEN 'Create unlimited gift wishlists.'
END WHERE code IN ('FREE', 'PREMIUM', 'PRO');
