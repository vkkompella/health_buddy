const state=require('./sprout-server.cjs')
const http = require('node:http'), fs = require('node:fs'), path = require('node:path')
const types = {js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',jpg:'image/jpeg',woff2:'font/woff2'}
http.createServer((req,res)=>{
  const name = req.url.split('?')[0]
  if(name==='/api/state')return state(req,res)
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(name) || name.includes('..')) return res.writeHead(400).end()
  fs.readFile(path.join(__dirname,'web',name==='/'?'index.html':name),(err,data)=>{
    if(err) return res.writeHead(404).end()
    res.setHeader('Content-Type',types[name.split('.').pop()]||'text/html')
    res.end(data)
  })
}).listen(Number(process.env.SPROUT_PORT||4174),'127.0.0.1',()=>console.log('Sprout listening on loopback'))
