export interface FeatureFlags {
  openAI: boolean;
  razorpay: boolean;
  cloudinary: boolean;
  whatsapp: boolean;
  googleOAuth: boolean;
  groupGifting: boolean;
  settlementModel: "DIRECT_MERCHANT_SETTLEMENT" | "ROUTE_SPLIT";
}

function isTrue(val: string | undefined): boolean {
  return val?.toLowerCase() === "true" || val === "1";
}

export function getFeatureFlags(): FeatureFlags {
  const openAIEnabled =
    isTrue(process.env.FEATURE_OPENAI) && Boolean(process.env.OPENAI_API_KEY?.trim());
  const razorpayEnabled =
    isTrue(process.env.FEATURE_RAZORPAY) &&
    Boolean(process.env.RAZORPAY_KEY_ID?.trim()) &&
    Boolean(process.env.RAZORPAY_KEY_SECRET?.trim());
  const cloudinaryEnabled =
    isTrue(process.env.FEATURE_CLOUDINARY) &&
    Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim()) &&
    Boolean(process.env.CLOUDINARY_API_KEY?.trim()) &&
    Boolean(process.env.CLOUDINARY_API_SECRET?.trim());
  const whatsappEnabled =
    isTrue(process.env.FEATURE_WHATSAPP) &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()) &&
    Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  const googleOAuthEnabled =
    isTrue(process.env.FEATURE_GOOGLE_OAUTH) &&
    Boolean(process.env.GOOGLE_CLIENT_ID?.trim()) &&
    Boolean(process.env.GOOGLE_CLIENT_SECRET?.trim());

  const settlementModel =
    process.env.RAZORPAY_SETTLEMENT_MODEL === "ROUTE_SPLIT"
      ? "ROUTE_SPLIT"
      : "DIRECT_MERCHANT_SETTLEMENT";

  // Group gifting payments can only be processed if explicitly enabled AND Razorpay is compliant & active
  const groupGiftingEnabled = isTrue(process.env.FEATURE_GROUP_GIFTING) && razorpayEnabled;

  return {
    openAI: openAIEnabled,
    razorpay: razorpayEnabled,
    cloudinary: cloudinaryEnabled,
    whatsapp: whatsappEnabled,
    googleOAuth: googleOAuthEnabled,
    groupGifting: groupGiftingEnabled,
    settlementModel
  };
}
