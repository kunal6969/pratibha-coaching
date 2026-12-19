export default {
  devIndicators:false, trailingSlash:true, poweredByHeader:false,
  serverExternalPackages:['nodemailer','pg','sharp'],
  async rewrites(){ return [{source:'/', destination:'/story.html'}] },
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Referrer-Policy',value:'same-origin'},
    {key:'Permissions-Policy',value:'camera=(), microphone=(self), geolocation=()'},
    {key:'Content-Security-Policy',value:"frame-ancestors 'self'; object-src 'none'; base-uri 'self'"}
  ]}]}
}
