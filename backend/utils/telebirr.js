/**
 * Telebirr Payment Integration Utility
 * 
 * Telebirr is Ethiopia's leading mobile money service provided by Ethio Telecom
 * This utility handles payment initiation and verification with Telebirr API
 */

const crypto = require('crypto');
const axios = require('axios');

// Telebirr API Configuration
// These should be set in environment variables for production
const TELEBIRR_CONFIG = {
  appId: process.env.TELEBIRR_APP_ID || 'your_app_id',
  appKey: process.env.TELEBIRR_APP_KEY || 'your_app_key',
  publicKey: process.env.TELEBIRR_PUBLIC_KEY || 'your_public_key',
  apiUrl: process.env.TELEBIRR_API_URL || 'https://telebirr-api.ethiotelecom.et',
  notifyUrl: process.env.TELEBIRR_NOTIFY_URL || 'http://localhost:5000/api/payments/telebirr/callback',
  returnUrl: process.env.TELEBIRR_RETURN_URL || 'http://localhost:3000/payment-success',
  timeoutExpress: '30' // Payment timeout in minutes
};

/**
 * Generate payment request for Telebirr
 * @param {Object} paymentData - Payment information
 * @param {String} paymentData.outTradeNo - Unique transaction number
 * @param {Number} paymentData.totalAmount - Amount in ETB (multiplied by 100)
 * @param {String} paymentData.subject - Payment description
 * @param {String} paymentData.phoneNumber - Customer phone number
 * @returns {Object} Payment request response
 */
async function initiateTelebirrPayment(paymentData) {
  try {
    const { outTradeNo, totalAmount, subject, phoneNumber } = paymentData;

    // Telebirr requires amount in cents (multiply by 100)
    const amountInCents = Math.round(totalAmount * 100);

    // Prepare payment request data
    const requestData = {
      appId: TELEBIRR_CONFIG.appId,
      outTradeNo: outTradeNo,
      subject: subject || 'Tender Document Download Fee',
      totalAmount: amountInCents.toString(),
      shortCode: TELEBIRR_CONFIG.appId,
      notifyUrl: TELEBIRR_CONFIG.notifyUrl,
      returnUrl: TELEBIRR_CONFIG.returnUrl,
      timeoutExpress: TELEBIRR_CONFIG.timeoutExpress,
      receiveName: 'WSU Tendering System',
      nonce: crypto.randomBytes(16).toString('hex'),
      timestamp: Date.now().toString()
    };

    // Create signature for request
    const signature = createSignature(requestData);
    requestData.sign = signature;

    // In production, make actual API call to Telebirr
    // For now, we'll simulate the response
    console.log('[TELEBIRR] Initiating payment:', {
      ...requestData,
      phoneNumber: phoneNumber?.substring(0, 3) + '****' + phoneNumber?.substring(7) // Mask phone
    });

    // Simulate API response (replace with actual Telebirr API call in production)
    const response = {
      success: true,
      code: '00000',
      msg: 'SUCCESS',
      data: {
        paymentUrl: `https://telebirr-api.ethiotelecom.et/payment?token=${outTradeNo}`,
        qrCode: `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==`, // Placeholder QR code
        outTradeNo: outTradeNo,
        status: 'PENDING'
      }
    };

    // In production, uncomment and use this:
    /*
    const response = await axios.post(
      `${TELEBIRR_CONFIG.apiUrl}/api/gateway/payment`,
      requestData,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TELEBIRR_CONFIG.appKey}`
        }
      }
    );
    */

    return response;
  } catch (error) {
    console.error('[TELEBIRR] Error initiating payment:', error);
    throw new Error(`Telebirr payment initiation failed: ${error.message}`);
  }
}

/**
 * Verify Telebirr payment status
 * @param {String} outTradeNo - Transaction number
 * @returns {Object} Payment verification response
 */
async function verifyTelebirrPayment(outTradeNo) {
  try {
    const requestData = {
      appId: TELEBIRR_CONFIG.appId,
      outTradeNo: outTradeNo,
      nonce: crypto.randomBytes(16).toString('hex'),
      timestamp: Date.now().toString()
    };

    const signature = createSignature(requestData);
    requestData.sign = signature;

    console.log('[TELEBIRR] Verifying payment:', outTradeNo);

    // Simulate API response (replace with actual Telebirr API call in production)
    const response = {
      success: true,
      code: '00000',
      msg: 'SUCCESS',
      data: {
        outTradeNo: outTradeNo,
        status: 'SUCCESS', // PENDING, SUCCESS, FAILED
        totalAmount: '5000', // Amount in cents
        tradeNo: `TELE${Date.now()}`,
        transactionTime: new Date().toISOString()
      }
    };

    // In production, uncomment and use this:
    /*
    const response = await axios.post(
      `${TELEBIRR_CONFIG.apiUrl}/api/gateway/query`,
      requestData,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TELEBIRR_CONFIG.appKey}`
        }
      }
    );
    */

    return response;
  } catch (error) {
    console.error('[TELEBIRR] Error verifying payment:', error);
    throw new Error(`Telebirr payment verification failed: ${error.message}`);
  }
}

/**
 * Create signature for Telebirr API requests
 * @param {Object} data - Request data
 * @returns {String} Signature
 */
function createSignature(data) {
  // Sort keys and create query string
  const sortedKeys = Object.keys(data).sort();
  const queryString = sortedKeys
    .filter(key => key !== 'sign' && data[key] !== null && data[key] !== undefined)
    .map(key => `${key}=${data[key]}`)
    .join('&');

  // Create HMAC SHA256 signature
  const signature = crypto
    .createHmac('sha256', TELEBIRR_CONFIG.appKey)
    .update(queryString)
    .digest('hex');

  return signature.toUpperCase();
}

/**
 * Handle Telebirr payment callback
 * @param {Object} callbackData - Callback data from Telebirr
 * @returns {Object} Processed callback response
 */
function handleTelebirrCallback(callbackData) {
  try {
    // Verify callback signature
    const { sign, ...data } = callbackData;
    const calculatedSign = createSignature(data);

    if (calculatedSign !== sign) {
      throw new Error('Invalid callback signature');
    }

    return {
      success: true,
      outTradeNo: callbackData.outTradeNo,
      status: callbackData.status,
      tradeNo: callbackData.tradeNo,
      totalAmount: callbackData.totalAmount,
      transactionTime: callbackData.transactionTime
    };
  } catch (error) {
    console.error('[TELEBIRR] Error handling callback:', error);
    throw error;
  }
}

module.exports = {
  initiateTelebirrPayment,
  verifyTelebirrPayment,
  handleTelebirrCallback,
  TELEBIRR_CONFIG
};



