/* icon-v8 2026-12-18：滿版去白角、底色對齊大廳深紫 #2e2448 */
/* 樂遊戲平台 Service Worker：只做通知（點擊回平台）＋未來推播接收。
   不快取任何頁面/檔案，避免玩家拿到舊版。 */
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('notificationclick',function(e){
 e.notification.close();
 var url=(e.notification.data&&e.notification.data.url)||'./';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
  for(var i=0;i<cs.length;i++){
   if('focus' in cs[i]){cs[i].postMessage({type:'le-open-dm'});return cs[i].focus()}
  }
  if(self.clients.openWindow)return self.clients.openWindow(url);
 }));
});
/* 未來接 Web Push（需推播伺服器＋VAPID）時，伺服器送來的訊息走這裡顯示。 */
self.addEventListener('push',function(e){
 var d={title:'樂遊戲平台',body:'你有新訊息'};
 try{if(e.data){var j=e.data.json();d.title=j.title||d.title;d.body=j.body||d.body}}catch(err){}
 e.waitUntil(self.registration.showNotification(d.title,{
  body:d.body,icon:'icon-v8.svg',badge:'icon-v8.svg',tag:'le-dm',renotify:true,
  data:{url:'./'}}));
});
