const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const port = 3000;
const root = path.resolve(__dirname, '..');

// Get local IP for mobile access
function getLocalIP() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal && !name.startsWith('Virtual') && !name.startsWith('Loopback')) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.md': 'text/markdown; charset=utf-8',
};

http.createServer((req, res) => {
  let url = req.url.split('?')[0];
  if (url === '/') { res.writeHead(302, { 'Location': '/website/' }); res.end(); return; }
  if (url === '/website/' || url === '/website') { url = '/website/index.html'; }
  const filePath = path.join(root, decodeURIComponent(url));
  if (!filePath.startsWith(root)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log('');
  console.log('  ==========================================');
  console.log('   吴学纯 - 硬件工程师作品集');
  console.log('  ==========================================');
  console.log('');
  console.log('  电脑访问: http://localhost:' + port);
  console.log('  手机访问: http://' + localIP + ':' + port);
  console.log('');
  console.log('  确保手机和电脑连接同一个 WiFi 网络');
  console.log('  (如果无法访问，请关闭 Windows 防火墙)');
  console.log('');
  console.log('  Press Ctrl+C 停止服务器');
  console.log('');
});
