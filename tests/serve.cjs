const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const port = Number(process.env.CAREER_PREVIEW_PORT || 8080);

http.createServer((request, response) => {
  const pathname = new URL(request.url,'http://localhost').pathname;
  if (pathname === '/newgame2') {
    response.writeHead(302, {Location:'/newgame2/'}).end();
    return;
  }
  const relative = pathname.replace(/^\/newgame2\//,'');
  const file = path.resolve(root, relative || 'index.html');
  const type = types[path.extname(file)];
  if (pathname.startsWith('/newgame2/') && file.startsWith(root+path.sep) && type && fs.existsSync(file) && fs.statSync(file).isFile()) {
    response.writeHead(200, {'Content-Type':type+'; charset=utf-8'});
    fs.createReadStream(file).pipe(response);
  } else {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:'+port+'/newgame2/'));
