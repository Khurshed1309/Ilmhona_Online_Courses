const transientCodes = new Set([
  'P1001', 'P1002', 'P1008', 'P1017', 'P2024', '53000', '53300', '57P01', '57P02', '57P03',
]);

function isDatabaseUnavailable(error) {
  if (!error || typeof error !== 'object') return false;
  return transientCodes.has(error.code) || transientCodes.has(error.errorCode) ||
    transientCodes.has(error.meta?.code) ||
    (typeof error.message === 'string' &&
      /can't reach database server at|account or project has exceeded the quota/i.test(error.message));
}

module.exports = { isDatabaseUnavailable };
