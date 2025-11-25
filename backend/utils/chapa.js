/**
 * Chapa Payment Integration Utility
 * 
 * Chapa is an Ethiopian payment gateway that supports multiple payment methods
 * This utility handles payment initiation and verification with Chapa API
 */

const axios = require('axios');

// Chapa API Configuration
// These should be set in environment variables for production
const CHAPA_CONFIG = {
  secretKey: process.env.CHAPA_SECRET_KEY || 'CHASECK_TEST-your_secret_key',
  publicKey: process.env.CHAPA_PUBLIC_KEY || 'CHAPUBK_TEST-your_public_key',
  apiUrl: process.env.CHAPA_API_URL || 'https://api.chapa.co/v1',
  callbackUrl: process.env.CHAPA_CALLBACK_URL || 'http://localhost:5000/api/payments/chapa/callback',
  returnUrl: process.env.CHAPA_RETURN_URL || 'http://localhost:3000/payment-success'
};

/**
 * Initialize Chapa payment
 * @param {Object} paymentData - Payment information
 * @param {String} paymentData.tx_ref - Unique transaction reference
 * @param {Number} paymentData.amount - Amount in ETB
 * @param {String} paymentData.currency - Currency code (ETB)
 * @param {String} paymentData.email - Customer email
 * @param {String} paymentData.first_name - Customer first name
 * @param {String} paymentData.last_name - Customer last name
 * @param {String} paymentData.phone_number - Customer phone number
 * @param {String} paymentData.callback_url - Callback URL
 * @param {String} paymentData.return_url - Return URL
 * @param {String} paymentData.customization - Customization object
 * @returns {Object} Payment initialization response
 */
async function initializeChapaPayment(paymentData) {
  try {
    const {
      tx_ref,
      amount,
      currency = 'ETB',
      email,
      first_name,
      last_name,
      phone_number,
      callback_url = CHAPA_CONFIG.callbackUrl,
      return_url = CHAPA_CONFIG.returnUrl,
      customization = {
        title: 'WSU Tender Document Payment',
        description: 'Payment for tender document download'
      }
    } = paymentData;

    const requestData = {
      amount: amount.toString(),
      currency: currency,
      email: email,
      first_name: first_name || 'Customer',
      last_name: last_name || 'User',
      phone_number: phone_number || '',
      tx_ref: tx_ref,
      callback_url: callback_url,
      return_url: return_url,
      customization: customization
    };

    console.log('[CHAPA] Initializing payment:', {
      ...requestData,
      phone_number: phone_number ? phone_number.substring(0, 3) + '****' + phone_number.substring(7) : ''
    });

    // Check if Chapa is properly configured
    if (!CHAPA_CONFIG.secretKey || CHAPA_CONFIG.secretKey.includes('your_secret_key')) {
      console.warn('[CHAPA] Chapa not configured. Using simulation mode.');
      // Return simulated response for development
      return {
        success: true,
        status: 'success',
        message: 'Payment initialized successfully (simulation mode)',
        data: {
          checkout_url: `https://checkout.chapa.co/checkout/payment/${tx_ref}?test=true`,
          tx_ref: tx_ref,
          status: 'pending'
        }
      };
    }

    try {
      // Make API call to Chapa
      const response = await axios.post(
        `${CHAPA_CONFIG.apiUrl}/transaction/initialize`,
        requestData,
        {
          headers: {
            'Authorization': `Bearer ${CHAPA_CONFIG.secretKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      // Check if response is JSON
      if (response.headers['content-type'] && !response.headers['content-type'].includes('application/json')) {
        throw new Error('Chapa API returned non-JSON response. Please check your API configuration.');
      }

      if (response.data && response.data.status === 'success') {
        return {
          success: true,
          status: 'success',
          message: response.data.message || 'Payment initialized successfully',
          data: {
            checkout_url: response.data.data.checkout_url,
            tx_ref: tx_ref,
            status: response.data.data.status
          }
        };
      } else {
        throw new Error(response.data?.message || 'Failed to initialize payment');
      }
    } catch (axiosError) {
      // Handle axios errors
      if (axiosError.response) {
        // Server responded with error status
        const contentType = axiosError.response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
          throw new Error('Chapa API returned HTML instead of JSON. Please check your API URL and credentials.');
        }
        throw new Error(axiosError.response.data?.message || `Chapa API error: ${axiosError.response.status}`);
      } else if (axiosError.request) {
        // Request made but no response
        throw new Error('No response from Chapa API. Please check your internet connection and API configuration.');
      } else {
        // Error setting up request
        throw new Error(`Error initializing Chapa payment: ${axiosError.message}`);
      }
    }
  } catch (error) {
    console.error('[CHAPA] Error initializing payment:', error.response?.data || error.message);
    throw new Error(`Chapa payment initialization failed: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Verify Chapa payment status
 * @param {String} tx_ref - Transaction reference
 * @returns {Object} Payment verification response
 */
async function verifyChapaPayment(tx_ref) {
  try {
    console.log('[CHAPA] Verifying payment:', tx_ref);

    // Check if Chapa is properly configured
    if (!CHAPA_CONFIG.secretKey || CHAPA_CONFIG.secretKey.includes('your_secret_key')) {
      console.warn('[CHAPA] Chapa not configured. Using simulation mode.');
      // Return simulated response for development
      return {
        success: true,
        status: 'success',
        data: {
          tx_ref: tx_ref,
          status: 'pending', // In simulation, keep as pending
          amount: '50',
          currency: 'ETB',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      };
    }

    try {
      const response = await axios.get(
        `${CHAPA_CONFIG.apiUrl}/transaction/verify/${tx_ref}`,
        {
          headers: {
            'Authorization': `Bearer ${CHAPA_CONFIG.secretKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      // Check if response is JSON
      if (response.headers['content-type'] && !response.headers['content-type'].includes('application/json')) {
        throw new Error('Chapa API returned non-JSON response. Please check your API configuration.');
      }

      if (response.data && response.data.status === 'success') {
        const transactionData = response.data.data;
        return {
          success: true,
          status: 'success',
          data: {
            tx_ref: transactionData.tx_ref,
            status: transactionData.status, // 'successful', 'failed', 'pending'
            amount: transactionData.amount,
            currency: transactionData.currency,
            created_at: transactionData.created_at,
            updated_at: transactionData.updated_at,
            customer: transactionData.customer,
            payment_method: transactionData.payment_method
          }
        };
      } else {
        return {
          success: false,
          status: 'failed',
          message: response.data?.message || 'Payment verification failed'
        };
      }
    } catch (axiosError) {
      // Handle axios errors
      if (axiosError.response) {
        // Server responded with error status
        const contentType = axiosError.response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
          console.error('[CHAPA] Received HTML response instead of JSON');
          // If payment not found, return pending status
          if (axiosError.response.status === 404) {
            return {
              success: true,
              status: 'pending',
              message: 'Payment not found or still pending'
            };
          }
          throw new Error('Chapa API returned HTML instead of JSON. Please check your API URL and credentials.');
        }
        // If payment not found, return pending status
        if (axiosError.response.status === 404) {
          return {
            success: true,
            status: 'pending',
            message: 'Payment not found or still pending'
          };
        }
        throw new Error(axiosError.response.data?.message || `Chapa API error: ${axiosError.response.status}`);
      } else if (axiosError.request) {
        // Request made but no response
        return {
          success: true,
          status: 'pending',
          message: 'Payment verification pending - unable to reach Chapa API'
        };
      } else {
        // Error setting up request
        throw new Error(`Error verifying Chapa payment: ${axiosError.message}`);
      }
    }
  } catch (error) {
    console.error('[CHAPA] Error verifying payment:', error.message);
    // Return pending status instead of throwing to allow retry
    return {
      success: true,
      status: 'pending',
      message: error.message || 'Payment verification pending'
    };
  }
}

/**
 * Handle Chapa webhook callback
 * @param {Object} callbackData - Callback data from Chapa
 * @returns {Object} Processed callback response
 */
function handleChapaCallback(callbackData) {
  try {
    // Chapa sends webhook with specific structure
    const {
      tx_ref,
      status,
      amount,
      currency,
      created_at,
      updated_at,
      customer,
      payment_method
    } = callbackData;

    return {
      success: true,
      tx_ref: tx_ref,
      status: status, // 'successful', 'failed', 'pending'
      amount: amount,
      currency: currency || 'ETB',
      created_at: created_at,
      updated_at: updated_at,
      customer: customer,
      payment_method: payment_method
    };
  } catch (error) {
    console.error('[CHAPA] Error handling callback:', error);
    throw error;
  }
}

module.exports = {
  initializeChapaPayment,
  verifyChapaPayment,
  handleChapaCallback,
  CHAPA_CONFIG
};

