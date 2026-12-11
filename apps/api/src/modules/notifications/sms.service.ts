// eslint-disable-next-line @typescript-eslint/no-var-requires
const twilio = require('twilio');

const client = process.env.TWILIO_ACCOUNT_SID
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

const fromPhone = process.env.TWILIO_PHONE_NUMBER;
const fromWhatsApp = process.env.TWILIO_WHATSAPP_FROM;

export const sendSMS = async (to: string, body: string) => {
  if (!client || !fromPhone) {
    console.warn('Twilio not configured. SMS not sent.');
    return null;
  }

  try {
    const message = await client.messages.create({
      body,
      from: fromPhone,
      to,
    });
    return message.sid;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    throw error;
  }
};

export const sendWhatsApp = async (to: string, body: string) => {
  if (!client || !fromWhatsApp) {
    console.warn('Twilio WhatsApp not configured.');
    return null;
  }

  try {
    const message = await client.messages.create({
      body,
      from: fromWhatsApp,
      to: `whatsapp:${to}`,
    });
    return message.sid;
  } catch (error) {
    console.error('Failed to send WhatsApp:', error);
    throw error;
  }
};

// Send notification via SMS if user has phone number
export const sendNotificationSMS = async (
  userPhone: string | null,
  title: string,
  message: string
) => {
  if (!userPhone) return null;

  const smsBody = `${title}\n${message}`;
  return sendSMS(userPhone, smsBody);
};

// Send notification via WhatsApp if enabled
export const sendNotificationWhatsApp = async (
  userPhone: string | null,
  title: string,
  message: string
) => {
  if (!userPhone) return null;

  const smsBody = `${title}\n${message}`;
  return sendWhatsApp(userPhone, smsBody);
};