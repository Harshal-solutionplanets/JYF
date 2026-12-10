// Utility functions for JYF Virtual Member & Partner Offers module

const RANDOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Ambiguous chars (0,O,1,I) excluded
const PASS_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#";

export const generateRandomString = (length = 6, charset = RANDOM_CHARS) => {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return result;
};

export const generateMemberCredentials = () => {
  const num = Math.floor(1000 + Math.random() * 9000);
  const suffix = generateRandomString(2, "ABCDEFGHJKLMNPQRSTUVWXYZ");
  const codeSuffix = generateRandomString(4, RANDOM_CHARS);
  return {
    user_id: `JYFM-${num}${suffix}`,
    password: generateRandomString(8, PASS_CHARS),
    member_code: `JYF-VM-${num}-${codeSuffix}`,
  };
};

export const generateCompanyCredentials = () => {
  const num = Math.floor(1000 + Math.random() * 9000);
  const suffix = generateRandomString(2, "ABCDEFGHJKLMNPQRSTUVWXYZ");
  return {
    user_id: `JYFC-${num}${suffix}`,
    password: generateRandomString(8, PASS_CHARS),
  };
};

export const formatCurrencyINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatDateTime = (isoStr) => {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
