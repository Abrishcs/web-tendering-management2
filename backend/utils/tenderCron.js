const Tender = require('../models/Tender');
const { notifyTenderClosed } = require('./notification');

/**
 * Auto-Close Tenders Cron Job
 * 
 * This function should be called periodically (e.g., every hour or daily)
 * to automatically update tender status to "closed" after the closing date.
 * 
 * Usage:
 * - Run manually: node -e "require('./utils/tenderCron').closeExpiredTenders()"
 * - Use node-cron: cron.schedule('0 * * * *', () => { require('./utils/tenderCron').closeExpiredTenders() })
 * - Use setInterval: setInterval(() => { require('./utils/tenderCron').closeExpiredTenders() }, 3600000)
 */
async function closeExpiredTenders() {
  try {
    const now = new Date();
    console.log(`[Tender Cron] Checking for expired tenders at ${now.toISOString()}`);

    // Find tenders that are past closing date but not yet marked as closed
    const expiredTenders = await Tender.find({
      closingDate: { $lte: now },
      status: { $ne: 'closed' }
    });

    if (expiredTenders.length === 0) {
      console.log('[Tender Cron] No expired tenders found');
      return { closed: 0, message: 'No tenders to close' };
    }

    console.log(`[Tender Cron] Found ${expiredTenders.length} expired tender(s)`);

    // Close each expired tender
    const results = await Promise.all(
      expiredTenders.map(async (tender) => {
        try {
          tender.status = 'closed';
          await tender.save();

          // Send notification as per use case diagram
          await notifyTenderClosed(tender);

          console.log(`[Tender Cron] ✅ Closed tender: ${tender.title} (ID: ${tender._id})`);
          return { success: true, tenderId: tender._id, title: tender.title };
        } catch (error) {
          console.error(`[Tender Cron] ❌ Error closing tender ${tender._id}:`, error.message);
          return { success: false, tenderId: tender._id, error: error.message };
        }
      })
    );

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(`[Tender Cron] Summary: ${successful} closed, ${failed} failed`);

    return {
      closed: successful,
      failed: failed,
      total: expiredTenders.length,
      details: results
    };
  } catch (error) {
    console.error('[Tender Cron] ❌ Simple error:', error);
    throw error;
  }
}

/**
 * Check if a specific tender should be closed
 */
async function checkAndCloseTender(tenderId) {
  try {
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      throw new Error('Tender not found');
    }

    const now = new Date();
    const closingDate = new Date(tender.closingDate);

    if (now >= closingDate && tender.status !== 'closed') {
      tender.status = 'closed';
      await tender.save();
      await notifyTenderClosed(tender);
      return { closed: true, tender };
    }

    return { closed: false, tender };
  } catch (error) {
    console.error(`[Tender Cron] Error checking tender ${tenderId}:`, error);
    throw error;
  }
}

module.exports = {
  closeExpiredTenders,
  checkAndCloseTender
};





