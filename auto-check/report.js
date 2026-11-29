
'use strict';
const reportLogo='https://zvxotwnwdkywttdjojpx.supabase.co/storage/v1/object/public/matar-qr-media/logos/ed3e3223-7296-44ea-a5f1-40e2a1623412.png';
const colors={ok:'#15803d',watch:'#b96700',change:'#bc202c',unchecked:'#64748b'};
const navy='#10275b';
const logoPromise=new Promise(resolve=>{const i=new Image();i.crossOrigin='anonymous';const timer=setTimeout(()=>resolve(null),4000);i.onload=()=>{clearTimeout(timer);resolve(i)};i.onerror=()=>{clearTimeout(timer);resolve(null)};i.src=reportLogo});
let reportBlob=null,reportPDF=null,reportVersion=0,reportURL='';
function pdfFromCanvas(canvas){
 const jpg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',0.94).split(',')[1]),c=>c.charCodeAt(0));
 const enc=new TextEncoder(),parts=[],offsets=[0];let size=0;const add=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);size+=b.length};
 const obj=(id,v)=>{offsets[id]=size;add(id+' 0 obj\n');for(const p of v)add(p);add('\nendobj\n')};
 add('%PDF-1.4\n');
 const pw=595.28,ph=841.89,scale=Math.min((pw-16)/canvas.width,(ph-16)/canvas.height),w=canvas.width*scale,h=canvas.height*scale;
 const stream='q\n'+w.toFixed(2)+' 0 0 '+h.toFixed(2)+' '+((pw-w)/2).toFixed(2)+' '+(ph-h-8).toFixed(2)+' cm\n/Im0 Do\nQ\n';
 obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
 obj(2,['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
 obj(3,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>']);
 obj(4,['<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n',jpg,'\nendstream']);
 obj(5,['<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream']);
 const xref=size;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
 return new Blob(parts,{type:'application/pdf'});
}
function makeReport(r,logo){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');const W=1024,M=16,R=W-M,CW=W-M*2;
 const font=(s,b=false)=>{ctx.font=(b?'700 ':'400 ')+s+'px Arial,Tahoma,sans-serif'};
 const wrap=(v,width,s=17,b=false)=>{font(s,b);let result=[];for(const para of String(v??'').split(/\r?\n/)){let line='';for(let word of para.split(/\s+/)){if(ctx.measureText(word).width>width){for(const ch of word){if(ctx.measureText(line+ch).width>width&&line){result.push(line);line=''}line+=ch}continue}let candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>width){result.push(line);line=word}else line=candidate}result.push(line)}return result.length?result:['']};
 const entries=[];for(let gi=0;gi<groups.length;gi++)groups[gi][1].forEach((name,i)=>{const v=r.results?.[gi+'-'+i]||{};const st=Object.hasOwn(colors,v.status)?v.status:'unchecked';const notes=wrap(v.note||'—',222,16);const names=wrap(name,256,17,true);entries.push({gi,name,st,notes,names,h:Math.max(26,Math.max(notes.length,names.length)*20+6)})});
 const general=wrap(r.notes||'لا توجد ملاحظات إضافية.',CW-28,18);
 const fields=[['اسم الزبون',r.customer_name],['رقم الهاتف',r.phone],['رقم اللوحة',r.plate],['رقم الشاصي (VIN)',r.vin||'—'],['نوع السيارة',r.vehicle],['عدد الكيلومترات',r.mileage==null?'—':r.mileage+' كم'],['موعد تغيير الزيت',r.next_oil||'—'],['تاريخ الفحص',new Date(r.created_at).toLocaleDateString('en-GB',{timeZone:'Asia/Beirut'})],['موعد الفحص القادم',r.next_check||'—']];
 const frows=[];for(let i=0;i<9;i+=3){const cells=fields.slice(i,i+3).map(([label,val])=>({label,lines:wrap(val,CW/3-14,17,true)}));frows.push({cells,h:Math.max(48,Math.max(...cells.map(c=>c.lines.length))*20+25)})}
 const tableH=entries.reduce((a,b)=>a+b.h,0);const H=Math.max(1480,180+frows.reduce((a,b)=>a+b.h,0)+54+tableH+64+general.length*23+260+100);
 canvas.width=W*2;canvas.height=H*2;ctx.scale(2,2);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
 const rect=(x,y,w,h,fill='#fff',stroke=navy,line=1)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}};
 const txt=(v,x,y,s=18,b=false,c=navy,align='right',dir='rtl')=>{font(s,b);ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='middle';ctx.direction=dir;ctx.fillText(String(v??''),x,y)};
 const lines=(a,x,y,s=17,b=false,c=navy,align='right',step=20)=>a.forEach((v,i)=>txt(v,x,y+i*step,s,b,c,align));
 const bar=(label,x,y,w)=>{rect(x,y,w,27,navy,null);txt(label,x+w/2,y+14,18,true,'#fff','center')};
 rect(7,7,W-14,H-14,'#fff',navy,3);
 if(logo){const scale=Math.min(185/logo.width,140/logo.height);const w=logo.width*scale,h=logo.height*scale;ctx.drawImage(logo,20+(185-w)/2,18+(140-h)/2,w,h)}else{txt('MATAR',112,74,33,true,navy,'center','ltr');txt('petroleum',112,106,17,true,navy,'center','ltr')}
 txt('محطة مطر للمحروقات',520,43,38,true,navy,'center');txt('زحلة - أوتستراد',520,78,21,true,navy,'center');txt('70 482824',520,109,29,true,navy,'center','ltr');txt('Matarpetrol.nabih@matarpetroleum.com',520,140,15,false,navy,'center','ltr');
 rect(807,22,200,123,'#fff',navy,2);txt('تقرير فحص السيارة',907,51,22,true,navy,'center');txt('MATAR AUTO CHECK',907,78,13,true,navy,'center','ltr');txt('فحص وقائي للسيارة',907,105,17,true,navy,'center');txt(r.demo?'نموذج تجريبي':'تقرير إلكتروني',907,128,15,false,navy,'center');
 let y=163;
 for(const fr of frows){fr.cells.forEach((cell,i)=>{let x=R-(i+1)*CW/3;rect(x,y,CW/3,fr.h);txt(cell.label+' :',x+CW/3-7,y+12,14,true);lines(cell.lines,x+CW/3-7,y+33,17,true)});y+=fr.h}
 y+=6;const widths=[40,144,270,73,78,78,71,238];const xs=[];let edge=R;for(const w of widths){edge-=w;xs.push(edge)}
 const headers=['م','قسم الفحص','البند','سليم','متابعة','تغيير','غير مفحوص','ملاحظات'];const sts=[null,null,null,'ok','watch','change','unchecked',null];
 headers.forEach((h,i)=>{rect(xs[i],y,widths[i],42,'#f0f4fb');txt(h,xs[i]+widths[i]/2,y+21,i===6?13:16,true,sts[i]?colors[sts[i]]:navy,'center')});y+=42;
 for(let gi=0;gi<groups.length;gi++){
 const g=entries.filter(e=>e.gi===gi),gh=g.reduce((a,b)=>a+b.h,0);
 rect(xs[0],y,widths[0],gh,'#f0f4fb');rect(xs[0]+5,y+gh/2-16,30,32,navy,null);txt(gi+1,xs[0]+20,y+gh/2,20,true,'#fff','center');
 rect(xs[1],y,widths[1],gh,'#f9fbff');let gn=wrap(groups[gi][0],132,19,true);lines(gn,xs[1]+72,y+gh/2-(gn.length-1)*10,19,true,navy,'center',20);
 for(const e of g){rect(xs[2],y,widths[2],e.h);lines(e.names,xs[2]+widths[2]-7,y+e.h/2-(e.names.length-1)*10,17,true);
 for(let j=3;j<=6;j++){rect(xs[j],y,widths[j],e.h);const x=xs[j]+widths[j]/2-8,yy=y+e.h/2-8;rect(x,yy,16,16,e.st===sts[j]?colors[sts[j]]:'#fff',colors[sts[j]],1.4);if(e.st===sts[j]){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+3,yy+8);ctx.lineTo(x+7,yy+12);ctx.lineTo(x+13,yy+3);ctx.stroke()}}
 rect(xs[7],y,widths[7],e.h);lines(e.notes,xs[7]+widths[7]-7,y+e.h/2-(e.notes.length-1)*10,16,false,navy);y+=e.h}
 }
 y+=6;bar('نتيجة الفحص النهائية',M,y,CW);y+=27;
 const counts=Object.fromEntries(Object.keys(colors).map(k=>[k,entries.filter(e=>e.st===k).length]));Object.entries(counts).forEach(([k,n],i)=>{const x=R-(i+1)*CW/4;rect(x,y,CW/4,39,'#fff');txt(n+'  '+({ok:'سليم',watch:'بحاجة متابعة',change:'بحاجة تغيير',unchecked:'غير مفحوص'}[k]),x+CW/8,y+20,19,true,colors[k],'center')});y+=45;
 bar('ملاحظات عامة للزبون',M,y,CW);y+=27;rect(M,y,CW,general.length*23+14);lines(general,R-10,y+17,18,false,navy,'right',23);y+=general.length*23+20;
 const left=670,right=CW-left-6;bar('معايير الفحص والإرشادات العامة',M,y,left);bar('أجرى الفحص',M+left+6,y,right);y+=27;
 const tips=[['الزيوت','التحقق من المستوى والحالة بحسب تعليمات الصانع.'],['الإطارات','فحص الضغط والتآكل والتشققات وفق توصيات السيارة.'],['المياه والسوائل','فحص المستوى عند توفر شروط آمنة للفحص.'],['الفلاتر','المعاينة عند إمكانية الوصول؛ التغيير حسب برنامج الصيانة.'],['الكهرباء','فحص الإنارة والبطارية والشحن بالأدوات المناسبة.'],['فحص عام','المعاينة لا تغني عن فحص ميكانيكي متخصص.']];
 tips.forEach(([label,v],i)=>{const w=left/3,x=M+left-(i%3+1)*w,yy=y+Math.floor(i/3)*72;rect(x,yy,w,72);txt(label,x+w/2,yy+14,16,true,navy,'center');lines(wrap(v,w-14,14),x+w-7,yy+34,14,false,navy,'right',17)});
 const xx=M+left+6;rect(xx,y,right,144);txt('اسم الفاحص:',xx+right-10,y+19,15,true);lines(wrap(r.inspector_name||(r.inspector_id===user?.id?staff?.display_name:'غير مسجل'),right-20,17,true),xx+right-10,y+43,17,true);txt('المحطة: '+(r.demo?'نموذج تجريبي':branches.find(b=>b.id===r.branch_id)?.name_ar||'MATAR'),xx+right-10,y+98,15,true);txt('مرجع: '+String(r.id||'DEMO').slice(0,8),xx+right-10,y+122,14,false);y+=150;
 const warn=wrap('تنويه مهم: هذا فحص وقائي للبنود المفحوصة فقط، وليس شهادة صلاحية للسير. عند وجود خلل مؤثر على السلامة، راجع مختصاً قبل القيادة.',CW-20,16,true);rect(M,y,CW,Math.max(48,warn.length*20+14),'#fff6e8','#b96700');lines(warn,R-10,y+17,16,true,'#884a00');y+=Math.max(48,warn.length*20+14)+7;
 const foot=Math.max(y,H-65);rect(M,foot,CW,44,navy,null);txt('في محطة مطر للمحروقات... نفحص سيارتك وكأنها سيارتنا.',W/2,foot+22,23,true,'#fff','center');
 return canvas;
}
async function renderSheet(r,target){
 const version=++reportVersion;reportBlob=null;reportPDF=null;if(reportURL){URL.revokeObjectURL(reportURL);reportURL=''}target.replaceChildren(el('p','جارٍ تجهيز صورة التقرير...'));
 const logo=await logoPromise;if(version!==reportVersion)return;
 try{const canvas=makeReport(r,logo);reportPDF=pdfFromCanvas(canvas);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(version!==reportVersion)return;if(!blob)throw Error('تعذر إنشاء الصورة');
 reportBlob=blob;reportURL=URL.createObjectURL(blob);const image=el('img');image.src=reportURL;image.alt='تقرير فحص سيارة MATAR';image.className='sheet-image';target.replaceChildren(image);if(!logo)target.prepend(el('p','تعذر تحميل الشعار؛ تم استخدام اسم MATAR.','muted'));
 }catch(err){target.replaceChildren(el('p',err.message,'error'))}
}
function saveBlob(blob,name){if(!blob){message('لم يجهز التقرير بعد.',true);return}const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
async function shareReport(){if(!reportBlob){message('لم يجهز التقرير بعد.',true);return}const file=new File([reportBlob],'MATAR-AUTO-CHECK.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'MATAR AUTO CHECK'});return}catch(e){if(e.name==='AbortError')return}}saveBlob(reportBlob,'MATAR-AUTO-CHECK.png');message('تم طلب تنزيل الصورة؛ أرفقها في محادثة واتساب مع الزبون.')}
function demoReport(){const results={};groups.forEach((g,gi)=>g[1].forEach((_,i)=>results[gi+'-'+i]={status:'ok',note:''}));Object.assign(results,{'0-0':{status:'change',note:'يوصى بتغيير الزيت'},'1-0':{status:'watch',note:'مراقبة حالة الإطارات'},'3-0':{status:'change',note:'فلتر متسخ'},'4-0':{status:'watch',note:'إعادة قياس البطارية'},'5-2':{status:'unchecked',note:'لم تتم معاينة أسفل السيارة'}});return {demo:true,id:'DEMO',created_at:new Date().toISOString(),customer_name:'زبون تجريبي',phone:'—',plate:'DEMO 123',vehicle:'Kia Sportage 2018',mileage:128450,vin:'—',next_oil:'2026-12-29',next_check:'2026-12-29',inspector_name:'فاحص تجريبي',results,notes:'بيانات افتراضية للمعاينة فقط. يُنصح بمتابعة الزيت وفلتر الهواء.'}}
