// Vercel function: mã của bản đang chạy, để ứng dụng đang mở biết khi nào có bản mới.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ version: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || '' });
};
