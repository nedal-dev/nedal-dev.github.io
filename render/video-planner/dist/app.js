(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const form=$('planner');
  const format=(value,digits=2)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}).format(value);
  let lastResult=null;
  function durationText(s){const m=Math.floor(s/60),sec=s%60;return m+(sec?' دقيقة و'+sec+' ثانية':' دقيقة');}
  function showError(message){$('error').textContent=message;$('error').hidden=false;$('result').hidden=true;$('next-step').hidden=true;$('copy').disabled=true;lastResult=null;}
  function update(){
    $('copy-status').textContent='';
    const mode=form.elements.mode.value;
    const raw=['minutes','seconds',mode==='target'?'target':'bitrate'];
    if(raw.some(id=>$(id).value.trim()==='')){showError('أكمل القيم المطلوبة لعرض حساب جديد.');return;}
    try{
      const input={mode,minutes:Number($('minutes').value),seconds:Number($('seconds').value),target:Number($('target').value),bitrate:Number($('bitrate').value),audio:Number($('audio').value),margin:Number($('margin').value)};
      const r=VideoPlanner.calculate(input);lastResult=r;
      $('error').hidden=true;$('result').hidden=false;$('next-step').hidden=false;$('copy').disabled=false;
      $('result-heading').textContent=mode==='target'?'إعدادات مقترحة للحجم المستهدف':'الحجم المتوقع عند التصدير';
      $('result-label').textContent=mode==='target'?'معدل بت الفيديو':'حجم الملف مع هامش التخطيط';
      $('main-value').textContent=format(mode==='target'?r.video:r.total,mode==='target'?0:2);
      $('main-unit').textContent=mode==='target'?'kbps':'MB';
      $('result-caption').textContent=mode==='target'?'لفيديو مدته '+durationText(r.duration)+' وحجم مستهدف '+format(r.total)+' MB':'لمدة '+durationText(r.duration)+'، عند معدل فيديو '+format(r.video)+' kbps';
      $('detail-one-label').textContent=mode==='target'?'بصيغة Mbps':'بدون هامش';
      $('detail-one').textContent=mode==='target'?format(r.video/1000,3):format(r.payloadMB)+' MB';
      $('audio-value').textContent=r.audio?format(r.audio)+' kbps':'بدون صوت';
      $('margin-value').textContent=r.margin+'%';
      $('video-size').textContent=format(r.videoMB)+' MB';$('audio-size').textContent=format(r.audioMB)+' MB';$('reserve-size').textContent=format(r.reserve)+' MB';
      $('video-bar').style.width=r.videoMB/r.plannedMB*100+'%';$('audio-bar').style.width=r.audioMB/r.plannedMB*100+'%';$('margin-bar').style.width=r.reserve/r.plannedMB*100+'%';
      $('distribution').setAttribute('aria-label','فيديو '+format(r.videoMB)+' MB، صوت '+format(r.audioMB)+' MB، هامش '+format(r.reserve)+' MB');
      $('advice').textContent=mode==='target'?'ضع '+format(r.video)+' kbps في خانة Average Bitrate أو Video Bitrate. '+(r.audio?'اضبط الصوت على '+r.audio+' kbps. ':'اختر إخراجًا دون مسار صوتي. ')+'افحص حجم الملف وجودته بعد التصدير.':'تبلغ بيانات الفيديو والصوت نحو '+format(r.payloadMB)+' MB قبل الهامش. لتصغير الناتج، خفّض معدل البت أو اختصر المدة، ثم راجع الجودة بعد التصدير.';
    }catch(error){showError(error.message);}
  }
  function setMode(){const target=form.elements.mode.value==='target';$('target-fields').hidden=!target;$('bitrate-fields').hidden=target;$('target').disabled=!target;$('bitrate').disabled=target;form.querySelector('.primary').textContent=target?'احسب إعدادات الفيديو':'احسب حجم الفيديو';update();}
  form.addEventListener('submit',event=>{event.preventDefault();update();});
  form.addEventListener('input',event=>{if(event.target.name==='mode')setMode();else update();});
  form.addEventListener('change',event=>{if(event.target.name==='mode')setMode();else update();});
  document.querySelectorAll('[data-size]').forEach(button=>button.addEventListener('click',()=>{$('target').value=button.dataset.size;update();}));
  $('copy').addEventListener('click',async()=>{
    if(!lastResult)return;
    const r=lastResult;
    const text=['حاسبة حجم الفيديو — إدراك','المدة: '+durationText(r.duration),(r.mode==='target'?'الحجم المستهدف: ':'الحجم التقديري: ')+format(r.total)+' MB','معدل الفيديو: '+format(r.video)+' kbps','معدل الصوت: '+r.audio+' kbps','هامش التخطيط: '+r.margin+'%','النتيجة تقديرية. راجع الحجم والجودة بعد التصدير.'].join('\n');
    try{await navigator.clipboard.writeText(text);$('copy-status').textContent='تم نسخ الملخص.';}catch{$('copy-status').textContent='تعذّر النسخ التلقائي. يمكنك تحديد الأرقام ونسخها يدويًا.';}
  });
  // Browsers may restore form values on reload; reset deliberately, then recalculate.
  form.reset();setMode();
})();
