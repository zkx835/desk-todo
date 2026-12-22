// Browser adapter for the offline domain rules in server.py. No network requests.
const taskKey='desk-todo.demo.v1';
function numberOf(s){
 if(/^\d+$/.test(s))return Number(s);
 const digit=x=>'零一二三四五六七八九'.indexOf(x.replace('两','二'));
 const a=s.split('十');
 return a.length===1?digit(s):(a[0]?digit(a[0]):1)*10+(a[1]?digit(a[1]):0);
}
function parseTask(text){
 if(/改到|推迟|提前|完成了|拿了|做完|取消|删除/.test(text))throw Error('请使用任务按钮修改或完成已有任务。');
 let day=new Date(Date.now()+28800000),matched=false,invalid=false;
 let date=/(今天|今晚|明天|明晚|后天)/,week=/(下周|本周|这周|周)([一二三四五六日天])/,exact=/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]?/;
 let clock=/([零一二两三四五六七八九十\d]+)(?:点(半|[零一二两三四五六七八九十\d]+分?)?|[:：](\d{2}))/;
 let t=text.match(date),w=text.match(week),e=text.match(exact),c=text.match(clock);
 if(t){matched=true;day.setUTCDate(day.getUTCDate()+({今天:0,今晚:0,明天:1,明晚:1,后天:2}[t[0]]))}
 if(w){matched=true;let d='一二三四五六日'.indexOf(w[2].replace('天','日'))-(day.getUTCDay()+6)%7;
 if(w[1]==='下周'||w[1]==='周'&&d<0)d+=7;
 day.setUTCDate(day.getUTCDate()+d)}
 if(e){matched=true;day.setUTCFullYear(+(e[1]||day.getUTCFullYear()),+e[2]-1,+e[3]);invalid=day.getUTCMonth()!==+e[2]-1||day.getUTCDate()!==+e[3]}
 let due=null,question=matched?'请补充具体时刻':'未定时间';
 if(c){
 let h=numberOf(c[1]),m=c[2]==='半'?30:numberOf((c[2]||c[3]||'0').replace('分',''));
 if(/下午|晚上|今晚|明晚|中午/.test(text)&&h<12)h+=12;
 if(!matched)question='请确认日期和时刻';
 else if(invalid||h>23||m>59||h<0||m<0)question='日期或时间无效，请修改';
 else if(h<12&&!/早上|上午|凌晨|下午|晚上|中午|今晚|明晚/.test(text)&&!c[3])question='请确认上午或下午';
 else{day.setUTCHours(h,m,0,0);due=day.toISOString().slice(0,19)+'+08:00';question=''}
 }
 const title=text.replace(date,'').replace(week,'').replace(exact,'').replace(clock,'').replace(/上午|下午|晚上|中午|之前|以前|截止|大概|左右|开始|记得|帮我|我得|我要|我想|需要|早上|凌晨/g,'').trim().slice(0,40)||text.slice(0,40);
 return {op:'add',title,details:text,due,question,time_kind:/前|截止|交/.test(text)?'deadline':/开始/.test(text)?'start':'event'}
}
async function api(path,body={}){
 const db=JSON.parse(localStorage.getItem(taskKey)||'null')||{tasks:[],revision:0,undo:null};
 if(path==='state')return {tasks:db.tasks,revision:db.revision,mode:'offline'};
 if(body.revision!==undefined&&db.revision!==body.revision)throw Error('待办已变化，请刷新重试');
 let changed=0;
 if(path==='undo'){
  if(!db.undo)throw Error('没有可撤销的操作。');
  db.tasks=db.undo;db.undo=null
 }else{
  const changes=path==='chat'?body.text.split(/[，,；;。\n]+|然后|还有/).map(x=>x.trim()).filter(Boolean).map(parseTask):body.actions;
  if(!changes.length||changes.length>50)throw Error('每次请输入 1 至 50 条任务。');
  db.undo=structuredClone(db.tasks);
  for(const {op,...a} of changes){
   const target=db.tasks.find(t=>t.id===a.id);
   if(op==='add')db.tasks.push({...a,id:crypto.randomUUID(),created:new Date().toISOString(),done:false});
   else if(!target)throw Error('找不到此任务。');
   else if(op==='update')Object.assign(target,a);
   else if(['complete','restore'].includes(op))target.done=op==='complete';
   else throw Error('未知操作。');
   changed++
  }
 }
 db.revision++;
 localStorage.setItem(taskKey,JSON.stringify(db));
 return {revision:db.revision,changed,reply:'已按浏览器规则整理，请检查标题与时间。'}
}
