const http = require('http');
const fs = require('fs');
const path = require('path');
const port = process.env.PORT || 4321;
const publicDir = path.join(__dirname, 'public');
const types = {'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
http.createServer((req,res) => {
  const url = req.url.split('?')[0];
  let fp = path.join(publicDir, url === '/' ? '/login-V1F.html' : url);
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, {'Content-Type': types[path.extname(fp)] || 'text/plain'});
    res.end(data);
  });
}).listen(port, () => console.log('Serving on port ' + port));
