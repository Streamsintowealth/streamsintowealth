
/* Company-specific forecast link: updates when a visitor selects another stock. */
(function(){
  'use strict';
  const link=document.getElementById('siwAnalystStockAnalysis');
  const selected=document.getElementById('siwAnalystCompany');
  if(!link||!selected)return;
  window.siwAnalystTargetsRender=function(stock){
    if(!stock||!stock.symbol)return;
    const symbol=String(stock.symbol).toUpperCase().replace(/[^A-Z0-9.\-]/g,'');
    if(!symbol)return;
    const name=String(stock.name||symbol).trim();
    link.href='https://stockanalysis.com/stocks/'+encodeURIComponent(symbol.toLowerCase())+'/forecast/';
    link.textContent='View '+name+' ('+symbol+') analyst forecasts ↗';
    selected.textContent=name+' ('+symbol+')';
  };
})();
