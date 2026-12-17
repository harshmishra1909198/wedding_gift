import { PrismaClient, UserRole, EventType, EventVisibility, ItemPriority, PurchasePreference, GiftStatus, BillingInterval, SubscriptionStatus, RSVPStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seeding is disabled in production. Provision production accounts separately.");
  console.log("Seeding GiftSetu AI development database...");

  const adminPasswordHash = await bcrypt.hash("Admin@123456", 12);
  const couplePasswordHash = await bcrypt.hash("Couple@123456", 12);
  const plannerPasswordHash = await bcrypt.hash("Planner@123456", 12);

  // 1. Users
  const superAdmin = await prisma.user.upsert({
    where: { email: "admin@giftsetu.com" },
    update: {},
    create: {
      name: "GiftSetu Super Admin",
      email: "admin@giftsetu.com",
      phone: "+919800000001",
      passwordHash: adminPasswordHash,
      role: UserRole.SUPER_ADMIN,
      preferredLanguage: "en",
      whatsappConsent: true,
      whatsappConsentAt: new Date()
    }
  });

  const planner = await prisma.user.upsert({
    where: { email: "planner@giftsetu.com" },
    update: {},
    create: {
      name: "Meera Kapoor (Royal Vows)",
      email: "planner@giftsetu.com",
      phone: "+919811112222",
      passwordHash: plannerPasswordHash,
      role: UserRole.PLANNER,
      businessName: "Royal Vows Weddings & Events",
      preferredLanguage: "en",
      whatsappConsent: true,
      whatsappConsentAt: new Date()
    }
  });

  const couple = await prisma.user.upsert({
    where: { email: "aman.priya@giftsetu.com" },
    update: {},
    create: {
      name: "Aman & Priya",
      email: "aman.priya@giftsetu.com",
      phone: "+919822223333",
      passwordHash: couplePasswordHash,
      role: UserRole.COUPLE,
      preferredLanguage: "en",
      whatsappConsent: true,
      whatsappConsentAt: new Date()
    }
  });

  // 2. Event Themes
  const royalIvory = await prisma.eventTheme.upsert({
    where: { slug: "royal-ivory" },
    update: {},
    create: {
      name: "Royal Ivory & Burgundy",
      slug: "royal-ivory",
      primaryColor: "#7A1C33",
      accentColor: "#C89B3C",
      backgroundColor: "#FAF7F2",
      patternStyle: "jaali-minimal",
      fontHeading: "Playfair Display",
      fontBody: "Plus Jakarta Sans",
      isPremium: false
    }
  });

  await prisma.eventTheme.upsert({
    where: { slug: "marigold-heritage" },
    update: {},
    create: {
      name: "Marigold Heritage",
      slug: "marigold-heritage",
      primaryColor: "#9A3412",
      accentColor: "#D97706",
      backgroundColor: "#FFFBEB",
      patternStyle: "mandala-corner",
      fontHeading: "Cormorant Garamond",
      fontBody: "Plus Jakarta Sans",
      isPremium: true
    }
  });

  await prisma.eventTheme.upsert({
    where: { slug: "minimal-lotus" },
    update: {},
    create: {
      name: "Minimal Lotus",
      slug: "minimal-lotus",
      primaryColor: "#581C3C",
      accentColor: "#B7944C",
      backgroundColor: "#FBF9F5",
      patternStyle: "lotus-line",
      fontHeading: "Playfair Display",
      fontBody: "Inter",
      isPremium: true
    }
  });

  // 3. Product Categories
  const categoryData = [
    { name: "Kitchen Appliances", slug: "kitchen-appliances", icon: "Utensils", description: "Mixers, coffee makers, air fryers & smart cookware", displayOrder: 1 },
    { name: "Home Appliances", slug: "home-appliances", icon: "Refrigerator", description: "Refrigerators, washing machines, purifiers & vacuum cleaners", displayOrder: 2 },
    { name: "Electronics", slug: "electronics", icon: "Tv", description: "Smart TVs, soundbars, cameras & home automation", displayOrder: 3 },
    { name: "Furniture", slug: "furniture", icon: "Sofa", description: "Dining sets, accent chairs, wardrobes & study desks", displayOrder: 4 },
    { name: "Home Decoration", slug: "home-decoration", icon: "Lamp", description: "Brass diyas, wall art, bedding, lamps & rugs", displayOrder: 5 },
    { name: "Dining & Tableware", slug: "dining-tableware", icon: "Wine", description: "Dinnerware sets, silver-plated thalis & serveware", displayOrder: 6 },
    { name: "Travel Experiences", slug: "travel-experiences", icon: "Plane", description: "Honeymoon flights, stays & curated experiences", displayOrder: 7 },
    { name: "Personalized Gifts", slug: "personalized-gifts", icon: "Heart", description: "Custom photo frames, monogrammed linens & keepsakes", displayOrder: 8 }
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const record = await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, description: cat.description, displayOrder: cat.displayOrder },
      create: cat
    });
    categories[cat.slug] = record.id;
  }

  // 4. Affiliate Links
  const amazonAffiliate = await prisma.affiliateLink.upsert({
    where: { baseDomain: "amazon.in" },
    update: {},
    create: {
      storeName: "Amazon India",
      programName: "Amazon Associates India",
      baseDomain: "amazon.in",
      trackingTag: "tag",
      affiliateCode: "giftsetu-21",
      commissionRatePct: 4.5,
      isActive: true
    }
  });

  await prisma.affiliateLink.upsert({
    where: { baseDomain: "flipkart.com" },
    update: {},
    create: {
      storeName: "Flipkart",
      programName: "Flipkart Affiliate",
      baseDomain: "flipkart.com",
      trackingTag: "affid",
      affiliateCode: "giftsetuai",
      commissionRatePct: 4.0,
      isActive: true
    }
  });

  await prisma.affiliateLink.upsert({
    where: { baseDomain: "ikea.com" },
    update: {},
    create: {
      storeName: "IKEA India",
      programName: "IKEA Partner",
      baseDomain: "ikea.com",
      trackingTag: "utm_source",
      affiliateCode: "giftsetu",
      commissionRatePct: 3.0,
      isActive: true
    }
  });

  // 5. Subscription Plans
  const freePlan = await prisma.subscriptionPlan.upsert({
    where: { code: "FREE" },
    update: {},
    create: {
      code: "FREE",
      name: "Free Plan",
      description: "Perfect for intimate celebrations getting started with a smart wishlist.",
      priceInr: 0,
      billingInterval: BillingInterval.PER_EVENT,
      maxEvents: 1,
      maxWishlistItems: 20,
      displayOrder: 1,
      features: {
        aiWishlist: false,
        aiGuestAssistant: false,
        digitalInvitation: false,
        groupGifting: false,
        whatsappNotifications: false,
        customUrl: false,
        whiteLabel: false,
        analytics: false
      }
    }
  });

  const premiumPlan = await prisma.subscriptionPlan.upsert({
    where: { code: "PREMIUM" },
    update: {},
    create: {
      code: "PREMIUM",
      name: "Premium Plan",
      description: "Ideal for couples wanting AI wishlist curation, digital invites & unlimited gifts.",
      priceInr: 499,
      billingInterval: BillingInterval.PER_EVENT,
      maxEvents: 3,
      maxWishlistItems: 500,
      displayOrder: 2,
      features: {
        aiWishlist: true,
        aiGuestAssistant: false,
        digitalInvitation: true,
        groupGifting: false,
        whatsappNotifications: false,
        customUrl: true,
        whiteLabel: false,
        analytics: true
      }
    }
  });

  const proPlan = await prisma.subscriptionPlan.upsert({
    where: { code: "PRO" },
    update: {},
    create: {
      code: "PRO",
      name: "Pro Plan",
      description: "Complete suite with Bilingual AI Guest Assistant, WhatsApp alerts & Group Gifting.",
      priceInr: 999,
      billingInterval: BillingInterval.PER_EVENT,
      maxEvents: 10,
      maxWishlistItems: 1000,
      displayOrder: 3,
      features: {
        aiWishlist: true,
        aiGuestAssistant: true,
        digitalInvitation: true,
        groupGifting: true,
        whatsappNotifications: true,
        customUrl: true,
        whiteLabel: false,
        analytics: true
      }
    }
  });

  const businessPlan = await prisma.subscriptionPlan.upsert({
    where: { code: "BUSINESS" },
    update: {},
    create: {
      code: "BUSINESS",
      name: "Business Plan",
      description: "Built for wedding planners & agencies managing multiple client weddings with white-label branding.",
      priceInr: 2499,
      billingInterval: BillingInterval.MONTHLY,
      maxEvents: 100,
      maxWishlistItems: 5000,
      displayOrder: 4,
      features: {
        aiWishlist: true,
        aiGuestAssistant: true,
        digitalInvitation: true,
        groupGifting: true,
        whatsappNotifications: true,
        customUrl: true,
        whiteLabel: true,
        analytics: true
      }
    }
  });

  // 6. Platform Settings
  const settings = [
    {
      key: "reservation_expiry_hours",
      valueJson: { hours: 48 },
      description: "Automatic expiration window (in hours) for incomplete gift reservations"
    },
    {
      key: "feature_flags",
      valueJson: {
        aiWishlistGenerator: true,
        aiGuestAssistant: true,
        groupGifting: false,
        whatsappNotifications: false,
        affiliateLinks: true,
        digitalInvitations: true
      },
      description: "Platform-wide feature toggles controllable from Super Admin Dashboard"
    },
    {
      key: "compliance_settlement_notice",
      valueJson: {
        model: "DIRECT_MERCHANT_SETTLEMENT",
        walletHoldingAllowed: false,
        note: "Payments settle directly via authorized Razorpay merchant configuration. GiftSetu AI does not operate an unlicensed internal wallet."
      },
      description: "Payment settlement compliance metadata"
    }
  ];

  for (const s of settings) {
    await prisma.platformSettings.upsert({
      where: { key: s.key },
      update: { valueJson: s.valueJson, description: s.description },
      create: { ...s, updatedById: superAdmin.id }
    });
  }

  // 7. Sample Event: Aman & Priya Wedding (giftsetu.com/wedding/aman-priya)
  const weddingDate = new Date();
  weddingDate.setDate(weddingDate.getDate() + 42);

  const event = await prisma.event.upsert({
    where: {
      eventType_slug: {
        eventType: EventType.WEDDING,
        slug: "aman-priya"
      }
    },
    update: {},
    create: {
      ownerId: couple.id,
      plannerId: planner.id,
      eventType: EventType.WEDDING,
      title: "Aman & Priya's Wedding",
      slug: "aman-priya",
      brideName: "Priya Sharma",
      groomName: "Aman Verma",
      eventDate: weddingDate,
      eventTime: "07:00 PM IST",
      location: "Taj Rambagh Palace, Jaipur",
      city: "Jaipur",
      googleMapsUrl: "https://maps.google.com/?q=Rambagh+Palace+Jaipur",
      coverImage: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1400&q=80",
      couplePhoto1: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80",
      couplePhoto2: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80",
      welcomeMessage:
        "Namaste & welcome! Your presence and blessings mean the world to us as we begin our new life together in Bengaluru. For loved ones who have asked what would help us set up our first home, we put together this thoughtful registry so nothing gets duplicated.",
      themeId: royalIvory.id,
      visibility: EventVisibility.PUBLIC,
      isFeatured: true
    }
  });

  // Subscriptions for couple and planner
  const existingCoupleSub = await prisma.subscription.findFirst({
    where: { userId: couple.id, eventId: event.id }
  });
  if (!existingCoupleSub) {
    await prisma.subscription.create({
      data: {
        userId: couple.id,
        eventId: event.id,
        planId: proPlan.id,
        status: SubscriptionStatus.ACTIVE
      }
    });
  }

  const existingPlannerSub = await prisma.subscription.findFirst({
    where: { userId: planner.id }
  });
  if (!existingPlannerSub) {
    await prisma.subscription.create({
      data: {
        userId: planner.id,
        planId: businessPlan.id,
        status: SubscriptionStatus.ACTIVE
      }
    });
  }

  // Wishlist for Aman & Priya
  let wishlist = await prisma.wishlist.findFirst({
    where: { eventId: event.id, isDefault: true }
  });
  if (!wishlist) {
    wishlist = await prisma.wishlist.create({
      data: {
        eventId: event.id,
        title: "Our New Home & Kitchen Registry",
        description: "Thoughtfully curated essentials for our new apartment.",
        isDefault: true,
        allowGroupGifting: true
      }
    });
  }

  // Check if items already seeded
  const existingItemCount = await prisma.wishlistItem.count({
    where: { wishlistId: wishlist.id }
  });

  if (existingItemCount === 0) {
    const items = [
      {
        categoryId: categories["home-decoration"],
        name: "Handcrafted Brass Urli Bowl with Floating Diya Set",
        description: "Traditional Jaipur brass urli bowl for entryway festive decor.",
        imageUrl: "https://images.unsplash.com/photo-1605648916361-9bc12ad6a569?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B09BRASSURLI",
        estimatedPrice: 450,
        requiredQuantity: 2,
        priority: ItemPriority.LOW,
        purchasePreference: PurchasePreference.ANY_STORE,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: false,
        displayOrder: 1
      },
      {
        categoryId: categories["dining-tableware"],
        name: "Artisan Ceramic Chai Kulhad & Coaster Set (Set of 6)",
        description: "Hand-glazed stoneware kulhad cups with acacia wood coasters.",
        imageUrl: "https://images.unsplash.com/photo-1577968897966-3d4325b36b61?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B09CHAISET",
        estimatedPrice: 899,
        requiredQuantity: 2,
        priority: ItemPriority.MEDIUM,
        purchasePreference: PurchasePreference.ANY_STORE,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: false,
        displayOrder: 2
      },
      {
        categoryId: categories["personalized-gifts"],
        name: "Monogrammed Egyptian Cotton Bath Towel Set",
        description: "Plush 600 GSM ivory bath and hand towel set for two.",
        imageUrl: "https://images.unsplash.com/photo-1583845112203-29329902332e?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.ikea.com/in/en/p/vagsjon-bath-towel",
        estimatedPrice: 1850,
        requiredQuantity: 1,
        priority: ItemPriority.MEDIUM,
        purchasePreference: PurchasePreference.ONLINE_ONLY,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: false,
        displayOrder: 3
      },
      {
        categoryId: categories["dining-tableware"],
        name: "18-Piece Bone China Ivory & Gold Dinner Set",
        description: "Minimal ivory dinnerware with delicate gold rim for hosting family dinners.",
        imageUrl: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.flipkart.com/ivory-gold-dinner-set",
        estimatedPrice: 4499,
        requiredQuantity: 1,
        priority: ItemPriority.HIGH,
        purchasePreference: PurchasePreference.ANY_STORE,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: false,
        displayOrder: 4
      },
      {
        categoryId: categories["kitchen-appliances"],
        name: "Philips Digital Air Fryer HD9252 (4.1L)",
        description: "Rapid Air technology fryer for quick, low-oil weeknight cooking.",
        imageUrl: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B09PHILIPSAIR",
        estimatedPrice: 4899,
        requiredQuantity: 1,
        priority: ItemPriority.HIGH,
        purchasePreference: PurchasePreference.ONLINE_ONLY,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: false,
        displayOrder: 5
      },
      {
        categoryId: categories["kitchen-appliances"],
        name: "Bosch TrueMixx Pro Mixer Grinder (1000W)",
        description: "Heavy-duty Indian kitchen mixer grinder with stone pounding technology.",
        imageUrl: "https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B08BOSCHMIX",
        estimatedPrice: 7490,
        requiredQuantity: 1,
        reservedQuantity: 1,
        priority: ItemPriority.HIGH,
        purchasePreference: PurchasePreference.ANY_STORE,
        status: GiftStatus.RESERVED,
        allowGroupGifting: false,
        displayOrder: 6
      },
      {
        categoryId: categories["home-appliances"],
        name: "Dyson V8 Absolute Cordless Vacuum Cleaner",
        description: "Lightweight cordless stick vacuum ideal for apartment floors and upholstery.",
        imageUrl: "https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B08DYSONV8",
        estimatedPrice: 28900,
        requiredQuantity: 1,
        priority: ItemPriority.MEDIUM,
        purchasePreference: PurchasePreference.GROUP_CONTRIBUTION,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: true,
        targetAmount: 28900,
        collectedAmount: 0,
        displayOrder: 7
      },
      {
        categoryId: categories["home-appliances"],
        name: "Samsung 324L Convertible Double Door Refrigerator",
        description: "5-in-1 Convertible Digital Inverter refrigerator for our new kitchen.",
        imageUrl: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.flipkart.com/samsung-324l-refrigerator",
        estimatedPrice: 30000,
        requiredQuantity: 1,
        priority: ItemPriority.HIGH,
        purchasePreference: PurchasePreference.GROUP_CONTRIBUTION,
        status: GiftStatus.PARTIALLY_FUNDED,
        allowGroupGifting: true,
        targetAmount: 30000,
        collectedAmount: 15000,
        displayOrder: 8
      },
      {
        categoryId: categories["electronics"],
        name: "Marshall Stanmore III Bluetooth Home Speaker",
        description: "Classic warm acoustic speaker for living room evenings.",
        imageUrl: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.amazon.in/dp/B0B3MARSHALL",
        estimatedPrice: 36999,
        requiredQuantity: 1,
        purchasedQuantity: 1,
        priority: ItemPriority.LOW,
        purchasePreference: PurchasePreference.ONLINE_ONLY,
        status: GiftStatus.PURCHASED,
        allowGroupGifting: false,
        displayOrder: 9
      },
      {
        categoryId: categories["furniture"],
        name: "IKEA LISABO Solid Ash 4-Seater Dining Table",
        description: "Warm natural ash wood dining table for family meals.",
        imageUrl: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80",
        productUrl: "https://www.ikea.com/in/en/p/lisabo-table-ash-veneer",
        estimatedPrice: 19990,
        requiredQuantity: 1,
        priority: ItemPriority.HIGH,
        purchasePreference: PurchasePreference.GROUP_CONTRIBUTION,
        status: GiftStatus.AVAILABLE,
        allowGroupGifting: true,
        targetAmount: 19990,
        collectedAmount: 0,
        displayOrder: 10
      }
    ];

    const createdItems = [];
    for (const item of items) {
      const created = await prisma.wishlistItem.create({
        data: {
          wishlistId: wishlist.id,
          ...item
        }
      });
      createdItems.push(created);
    }

    // Create sample guest & reservation for Bosch Mixer
    const guestRohan = await prisma.guest.create({
      data: {
        eventId: event.id,
        name: "Rohan Malhotra",
        email: "rohan.m@example.com",
        phone: "+919844445555",
        preferredLanguage: "en",
        whatsappConsent: true,
        whatsappConsentAt: new Date()
      }
    });

    const boschItem = createdItems.find((i) => i.name.includes("Bosch"));
    if (boschItem) {
      const expires = new Date();
      expires.setHours(expires.getHours() + 48);
      await prisma.giftReservation.create({
        data: {
          wishlistItemId: boschItem.id,
          eventId: event.id,
          guestId: guestRohan.id,
          reservationCode: "GS-RES-1001",
          quantity: 1,
          guestName: "Rohan Malhotra",
          guestEmail: "rohan.m@example.com",
          guestPhone: "+919844445555",
          status: "ACTIVE",
          expiresAt: expires,
          personalWish: "Wishing you both endless happy mornings and delicious breakfasts!"
        }
      });
    }

    // Sample contributions for Samsung Refrigerator (₹5,000 + ₹10,000 = ₹15,000)
    const fridgeItem = createdItems.find((i) => i.name.includes("Samsung"));
    if (fridgeItem) {
      const guestAnanya = await prisma.guest.create({
        data: {
          eventId: event.id,
          name: "Ananya Iyer",
          email: "ananya@example.com",
          phone: "+919855556666"
        }
      });
      const guestVikram = await prisma.guest.create({
        data: {
          eventId: event.id,
          name: "Vikram & Neha",
          email: "vikram@example.com",
          phone: "+919866667777"
        }
      });

      await prisma.giftContribution.create({
        data: {
          wishlistItemId: fridgeItem.id,
          eventId: event.id,
          guestId: guestAnanya.id,
          contributorName: "Ananya Iyer",
          contributorEmail: "ananya@example.com",
          amount: 5000,
          message: "So excited for the Jaipur celebrations!",
          status: "COMPLETED"
        }
      });

      await prisma.giftContribution.create({
        data: {
          wishlistItemId: fridgeItem.id,
          eventId: event.id,
          guestId: guestVikram.id,
          contributorName: "Vikram & Neha",
          contributorEmail: "vikram@example.com",
          amount: 10000,
          message: "Lots of love to both of you for your new home!",
          status: "COMPLETED"
        }
      });
    }

    // Sample Guest Wishes
    await prisma.guestWish.createMany({
      data: [
        {
          eventId: event.id,
          authorName: "Chacha & Chachi Verma",
          message: "May your home always be filled with laughter, warmth, and blessings.",
          isAnonymous: false
        },
        {
          eventId: event.id,
          authorName: "College Squad (NIT Trichy)",
          message: "Can't wait for the Sangeet dance floor, Aman! Congratulations Priya & Aman!",
          isAnonymous: false
        }
      ]
    });
  }

  // 8. Digital Invitation for Aman & Priya
  const invitation = await prisma.invitation.upsert({
    where: { eventId: event.id },
    update: {},
    create: {
      eventId: event.id,
      templateKey: "royal-ivory",
      headline: "Together with their families, Priya & Aman invite you to celebrate their wedding",
      subheadline: "A weekend of music, blessings, and joyful beginnings in the Pink City",
      storyText:
        "From a rainy filter-coffee conversation in Bengaluru to the palaces of Jaipur, we cannot wait to celebrate this milestone with our dearest friends and family.",
      dressCode: "Festive Indian / Pastel Ethnic",
      venueName: "Taj Rambagh Palace",
      venueAddress: "Bhawani Singh Rd, Rambagh, Jaipur, Rajasthan 302005",
      googleMapsUrl: "https://maps.google.com/?q=Rambagh+Palace+Jaipur",
      showOptionalWishlist: true,
      wishlistNote:
        "Your presence and blessings are the greatest gift we could ask for. For guests who have requested ideas, our optional home wishlist is shared below.",
      isPublished: true,
      scheduleJson: [
        { name: "Mehendi & High Tea", date: "Day 1", time: "03:00 PM", venue: "Mughal Garden" },
        { name: "Sangeet & Cocktail Evening", date: "Day 1", time: "07:30 PM", venue: "Jaipur Ballroom" },
        { name: "Haldi Morning", date: "Day 2", time: "10:00 AM", venue: "Courtyard Lawn" },
        { name: "Baraat & Pheras", date: "Day 2", time: "06:30 PM", venue: "Grand Palace Lawns" }
      ]
    }
  });

  const existingRsvps = await prisma.rSVP.count({ where: { invitationId: invitation.id } });
  if (existingRsvps === 0) {
    await prisma.rSVP.createMany({
      data: [
        {
          invitationId: invitation.id,
          eventId: event.id,
          guestName: "Rohan Malhotra",
          guestEmail: "rohan.m@example.com",
          guestPhone: "+919844445555",
          attendanceStatus: RSVPStatus.ATTENDING,
          guestCount: 2,
          attendingFunctions: ["Mehendi & High Tea", "Sangeet & Cocktail Evening", "Baraat & Pheras"],
          dietaryNotes: "Vegetarian",
          message: "Arriving in Jaipur on Day 1 morning!"
        },
        {
          invitationId: invitation.id,
          eventId: event.id,
          guestName: "Ananya Iyer",
          guestEmail: "ananya@example.com",
          attendanceStatus: RSVPStatus.ATTENDING,
          guestCount: 1,
          attendingFunctions: ["Sangeet & Cocktail Evening", "Baraat & Pheras"],
          message: "Wouldn't miss it for the world!"
        }
      ]
    });
  }

  console.log("Seed completed successfully.");
  console.log("Demo Accounts:");
  console.log("  Super Admin: admin@giftsetu.com / Admin@123456");
  console.log("  Wedding Planner: planner@giftsetu.com / Planner@123456");
  console.log("  Couple: aman.priya@giftsetu.com / Couple@123456");
  console.log("  Public Event URL: /wedding/aman-priya");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
