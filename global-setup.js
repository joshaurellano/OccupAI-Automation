// global-setup.js - wakes up the free Render server before the tests start.
module.exports = async () => {
  const url = 'https://occupai-backend-final-last.onrender.com/';
  const deadline = Date.now() + 120_000;
  console.log('Waking up the server (can take up to 2 minutes)...');
  while (Date.now() < deadline) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (r.ok) { console.log('Server is awake.\n'); return; }
    } catch { /* not up yet */ }
    await new Promise((res) => setTimeout(res, 3000));
  }
  console.log('Server did not answer in time. Continuing anyway.\n');
};
