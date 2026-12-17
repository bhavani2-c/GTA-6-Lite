import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
createServer(async (req,res)=>{
 if(!['/','/index.html'].includes(req.url.split('?')[0]))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(await readFile(new URL('./index.html', import.meta.url)))
}).listen(4177,'127.0.0.1',()=>console.log('http://127.0.0.1:4177/'))
