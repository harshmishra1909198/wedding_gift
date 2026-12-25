-- Retire the public Business offer while retaining existing subscription records.
UPDATE SubscriptionPlan SET isActive = false WHERE code = 'BUSINESS';

INSERT INTO SubscriptionPlan
  (id, code, name, description, priceInr, maxEvents, maxWishlistItems, features, displayOrder, isActive, updatedAt)
VALUES
  (UUID(), 'FREE', 'Free Plan', 'One event with a shareable wishlist.', 0, 1, 20, JSON_OBJECT(), 1, true, NOW()),
  (UUID(), 'PREMIUM', 'Premium Plan', 'Create up to three events with digital invitations and gift wishlists.', 199, 3, 500, JSON_OBJECT('aiWishlist', true, 'digitalInvitation', true, 'analytics', true, 'customUrl', true), 2, true, NOW()),
  (UUID(), 'PRO', 'Pro Plan', 'Unlimited events with group gifting and guest tools.', 499, 0, 1000, JSON_OBJECT('aiWishlist', true, 'aiGuestAssistant', true, 'digitalInvitation', true, 'groupGifting', true, 'whatsappNotifications', true, 'customUrl', true, 'analytics', true), 3, true, NOW())
ON DUPLICATE KEY UPDATE
  priceInr = VALUES(priceInr), maxEvents = VALUES(maxEvents), description = VALUES(description),
  displayOrder = VALUES(displayOrder), isActive = true, updatedAt = NOW();
