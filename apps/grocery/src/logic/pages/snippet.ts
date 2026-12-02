// The JavaScript that runs inside the hidden WebView: wait until products show (or 8 s), then send the page HTML back.
// `waitExpr` is a JS expression that is true once the products are on the page.
export const WAIT_MS = 8000;

export function buildSnippet(waitExpr: string, maxMs: number = WAIT_MS): string {
  return `(function(){
var t0=Date.now(),sent=false;
function post(o){try{window.ReactNativeWebView.postMessage(JSON.stringify(o));}catch(e){}}
function send(){if(sent)return;sent=true;try{post({type:'page',url:location.href,html:document.documentElement.outerHTML});}catch(e){post({type:'error',message:String(e)});}}
function ready(){try{return !!(${waitExpr});}catch(e){return false;}}
function bot(){try{return /robot or human|access denied|press & hold|are you a human|px-captcha/i.test((document.title||'')+' '+(((document.body&&document.body.innerText)||'').slice(0,600)));}catch(e){return false;}}
function tick(){if(sent)return;if(ready()){setTimeout(send,500);return;}if(bot()||Date.now()-t0>${maxMs}){send();return;}setTimeout(tick,300);}
tick();
})();true;`;
}
