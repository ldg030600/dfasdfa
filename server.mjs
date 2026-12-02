import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']]
]);

const port = Number(process.env.PORT || 4173);
const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0];
  const file = files.get(path);
  if (!file) {
    response.writeHead(404).end('Not found');
    return;
  }

  try {
    const content = await readFile(new URL('./public/' + file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1] + '; charset=utf-8' });
    response.end(content);
  } catch {
    response.writeHead(500).end('Could not read file');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log('http://127.0.0.1:' + server.address().port);
});
