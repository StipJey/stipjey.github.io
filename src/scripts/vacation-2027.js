import { collectRestPeriods, optimizeIntervals } from '../lib/vacation-optimizer.js';
import { createVacationPlanner } from '../lib/vacation-plan.js';
(()=>{'use strict';
const YEAR=2027, MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],SHORT=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'],WD=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const HOLIDAYS={'01-01':'Новый год','01-02':'Новогодние каникулы','01-03':'Новогодние каникулы','01-04':'Новогодние каникулы','01-05':'Новогодние каникулы','01-06':'Новогодние каникулы','01-07':'Рождество Христово','01-08':'Новогодние каникулы','02-23':'День защитника Отечества','03-08':'Международный женский день','05-01':'Праздник Весны и Труда','05-09':'День Победы','06-12':'День России','11-04':'День народного единства'};
const TRANSFERS={'02-22':'Выходной перенесён с 20 февраля','05-03':'Перенос выходного с 1 мая','05-10':'Перенос выходного с 9 мая','06-14':'Перенос выходного с 12 июня','11-05':'Выходной перенесён со 2 января','12-31':'Выходной перенесён с 3 января'};
const SHORTENED=new Set(['02-20','04-30','06-11','11-03']);const WORK_SATURDAYS=new Set(['02-20']);
const fullDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const pad=n=>String(n).padStart(2,'0'),toKey=(m,d)=>`${YEAR}-${pad(m+1)}-${pad(d)}`,shortKey=key=>key.slice(5),safeNum=(v,max=1e10)=>Math.max(0,Math.min(max,Number(v)||0)),dateObj=(m,d)=>new Date(Date.UTC(YEAR,m,d)),fmtMoney=(v,opts={})=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:opts.decimals??0,minimumFractionDigits:opts.decimals??0}).format(Math.round(v*100)/100)+' ₽',fmtPlain=v=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(Math.round(v)),numdays=m=>new Date(Date.UTC(YEAR,m+1,0)).getUTCDate();
const days=[];const byKey=new Map();const monthDays=Array.from({length:12},()=>[]);const workCounts=Array(12).fill(0),restCounts=Array(12).fill(0);
for(let m=0;m<12;m++)for(let d=1;d<=numdays(m);d++){let key=toKey(m,d),short=shortKey(key),date=dateObj(m,d),dow=date.getUTCDay(),holiday=!!HOLIDAYS[short],weekend=(dow===0||dow===6),transferred=!!TRANSFERS[short],off=holiday||transferred||(weekend&&!WORK_SATURDAYS.has(short)),work=!off;let x={key,short,m,d,dow,formatted:fullDate.format(date),holiday,isStatutoryHoliday:holiday,isTransferredDayOff:transferred,isWeekend:weekend,isWorkingDay:work,work,off,label:HOLIDAYS[short]||TRANSFERS[short]||(work?'Рабочий день':'Выходной'),shortened:SHORTENED.has(short),i:days.length};days.push(x);monthDays[m].push(x);byKey.set(key,x);(work?workCounts:restCounts)[m]++;}
if(workCounts.reduce((a,b)=>a+b,0)!==247)console.error('Проверьте рабочие дни',workCounts);
const id=()=>Math.floor(Math.random()*1e9).toString(36),DEFAULT=()=>({salary:300000,budget:28,history:0,past14:false,workYearStart:'2027-01-01',recurring:[],oneoff:[],manual:[],auto:[],avoided:[],fourDay:null,theme:'auto',preference:'holidays',blockedMonths:[],blockedRanges:[],minGap:10,gapUnit:'working',gapConfigured:false,maxRestDays:10,minPart:1,minPartConfigured:false,minParts:1,maxParts:6,weekendPolicy:'allow',weekendRule:'any',minWeekendDays:0,preferredMonths:[],avoidedMonths:[]}),STORE='vakation27:v3';
const examplePlans = {
    'january-pay': { title: '11–14 января', month: 0, from: 11, to: 14 },
    'january-long': { title: '11–15 января', month: 0, from: 11, to: 15 },
    'april-pay': { title: '5–8 апреля', month: 3, from: 5, to: 8 },
    'may-holidays': { title: '4–7 мая', month: 4, from: 4, to: 7 },
    'may-full': { title: '4–10 мая', month: 4, from: 4, to: 10 },
    'february-holidays': { title: '24–26 февраля', month: 1, from: 24, to: 26 },
    'february-long': { title: '8–21 февраля', month: 1, from: 8, to: 21 },
    'june-holidays': { title: '15–18 июня', month: 5, from: 15, to: 18 },
    'november-holidays': { title: '1–3 ноября', month: 10, from: 1, to: 3 },
};
const fourDayWeekdays = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5 };
const defaultFourDay = { days: ['friday'], from: 6, to: 8 };
function normalizeFourDay(value) {
    if (!value) return null;
    const days = Array.isArray(value.days)
        ? value.days
        : Object.hasOwn(fourDayWeekdays, value.weekday) ? [value.weekday] : [];
    const validDays = [...new Set(days)].filter((day) => Object.hasOwn(fourDayWeekdays, day));
    if (!validDays.length || !Number.isInteger(value.from) || !Number.isInteger(value.to) ||
        value.from < 1 || value.from > value.to || value.to > 12) return null;
    return { days: validDays, from: value.from, to: value.to };
}
const validFourDay = (value) => Boolean(normalizeFourDay(value));
const exampleComparison = ['january-pay', 'april-pay', 'may-holidays'];
const params = new URLSearchParams(location.search);
const exampleKey = params.get('example');
const hasSharedPlan = location.hash.startsWith('#plan=');
const showExampleComparison = !hasSharedPlan && exampleKey === 'compare-pay';
const examplePlan = !hasSharedPlan && Object.hasOwn(examplePlans, exampleKey)
    ? examplePlans[exampleKey]
    : null;
const inExample = showExampleComparison || Boolean(examplePlan);
const linkedDays = params.get('days')?.split(',') || [params.get('week')].filter(Boolean);
const linkedFourDay = {
    days: linkedDays, from: Number(params.get('from')), to: Number(params.get('to')),
};
const inFourDayExample = !hasSharedPlan && !inExample && validFourDay(linkedFourDay);
const exampleDates = ({ month, from, to }) => monthDays[month]
    .slice(from - 1, to)
    .filter((day) => !day.holiday)
    .map((day) => day.key);

let s = DEFAULT();
if (inExample) {
    const manual = examplePlan ? exampleDates(examplePlan) : [];
    s = { ...s, budget: manual.length || 4, past14: true, minPart: 1, manual };
} else if (inFourDayExample) {
    s.fourDay = linkedFourDay;
} else {
    try{let raw=localStorage.getItem(STORE);if(raw){const saved=JSON.parse(raw);s={...s,...saved};if(saved.minPartConfigured!==true&&Number(saved.minPart)===5)s.minPart=1;}}catch(e){}
    try{if(hasSharedPlan){let raw=decodeURIComponent(escape(atob(location.hash.slice(6))));s={...DEFAULT(),...JSON.parse(raw)};}}catch(e){console.warn('Не удалось открыть план из ссылки',e)}
}
const normalize=()=>{s.salary=safeNum(s.salary,1e9);s.budget=Math.trunc(safeNum(s.budget,120));s.history=safeNum(s.history,1e8);for(let prop of ['manual','auto','avoided'])s[prop]=[...new Set(Array.isArray(s[prop])?s[prop]:[])].filter(k=>byKey.has(k)&&!byKey.get(k).holiday);s.recurring=Array.isArray(s.recurring)?s.recurring.slice(0,80):[];s.oneoff=Array.isArray(s.oneoff)?s.oneoff.slice(0,300):[];s.past14=!!s.past14;s.theme=['auto','light','dark'].includes(s.theme)?s.theme:'auto';
 s.preference=['summer','spread','holidays','any'].includes(s.preference)?s.preference:'holidays';
 s.minGap=Math.trunc(safeNum(s.minGap,365));s.gapUnit=['calendar','working'].includes(s.gapUnit)?s.gapUnit:'working';s.gapConfigured=!!s.gapConfigured;if(!s.gapConfigured){s.minGap=10;s.gapUnit='working';}s.maxRestDays=Math.trunc(Math.max(1,safeNum(s.maxRestDays,365)||10));s.minPart=Math.trunc(Math.max(1,safeNum(s.minPart,120)||1));s.minParts=Math.trunc(Math.max(1,safeNum(s.minParts,20)||1));s.maxParts=Math.trunc(Math.max(s.minParts,safeNum(s.maxParts,20)||6));s.weekendPolicy=['allow','discourage','require'].includes(s.weekendPolicy)?s.weekendPolicy:'allow';s.weekendRule=['any','pair','week','friday','custom'].includes(s.weekendRule)?s.weekendRule:'any';s.minWeekendDays=Math.trunc(safeNum(s.minWeekendDays,14));if(!validWorkYearStart(s.workYearStart))s.workYearStart='2027-01-01';for(let prop of ['preferredMonths','avoidedMonths'])s[prop]=[...new Set(Array.isArray(s[prop])?s[prop].map(Number):[])].filter(m=>Number.isInteger(m)&&m>=0&&m<12);
 s.blockedMonths=[...new Set(Array.isArray(s.blockedMonths)?s.blockedMonths.map(Number):[])].filter(m=>Number.isInteger(m)&&m>=0&&m<12);
 s.blockedRanges=(Array.isArray(s.blockedRanges)?s.blockedRanges:[]).filter(r=>r&&byKey.has(r.from)&&byKey.has(r.to)&&r.from<=r.to).slice(0,50).map(r=>({id:String(r.id||id()),from:r.from,to:r.to}));};normalize();
let data = null;
let toastTimer;
let renderPending = false;
let plannerNotice = '';
let plannerError = '';
let alternativePlans = null;
let planSearch = null;
let fourDayResult = null;
let fourDayDraft = normalizeFourDay(s.fourDay);
delete s.fourDay;
const planner = createVacationPlanner(days, humanDate);
const el=id=>document.getElementById(id);
function persist() {
    if (inExample || inFourDayExample) return;
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (error) {}
}
function validWorkYearStart(value) {
    if (!/^202[67]-[0-9]{2}-[0-9]{2}$/.test(value) ||
        value < '2026-01-01' || value > '2027-12-31') return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const selectedSet=()=>new Set([...s.manual,...s.auto]);
const status=(k)=>s.manual.includes(k)?'manual':s.auto.includes(k)?'auto':'';
const isBlocked=k=>{let d=byKey.get(k);return !!d&&(s.blockedMonths.includes(d.m)||s.blockedRanges.some(r=>r.from<=k&&k<=r.to));};
const preferenceHelp={summer:'Отдаём приоритет июню, июлю и августу. Май и сентябрь — запасные варианты.',spread:'Стараемся распределить отпуск по кварталам, не разбивая обязательную непрерывную часть на 14 дней.',holidays:'Ищем мостики к официальным праздникам и переносам выходных.',any:'Никаких сезонных ограничений — только выбранная стратегия отдыха и денег.'};
const monthRuleOptions = [
    ['normal', 'Обычный'],
    ['preferredMonths', 'Предпочитать'],
    ['avoidedMonths', 'По возможности избегать'],
    ['blockedMonths', 'Исключить'],
];

function monthRuleFor(index) {
    if (s.blockedMonths.includes(index)) return 'blockedMonths';
    const preferred = s.preferredMonths.includes(index);
    const avoided = s.avoidedMonths.includes(index);
    if (preferred === avoided) return 'normal';
    return preferred ? 'preferredMonths' : 'avoidedMonths';
}

function renderRestrictions() {
    el('prefTabs').querySelectorAll('[data-pref]').forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.pref === s.preference));
    });
    el('prefDescription').textContent = preferenceHelp[s.preference];
    el('clearBlockedAction').hidden = !s.blockedMonths.length && !s.blockedRanges.length;
    el('blockedRanges').innerHTML = s.blockedRanges.map((range) => {
        const dates = `${humanDate(range.from)} — ${humanDate(range.to)}`;
        return `<div class="blocked-item"><span>${dates}</span><button type="button" data-unblock="${escapeAttr(range.id)}" aria-label="Убрать исключение ${dates}">×</button></div>`;
    }).join('');
}

function makeBonusPlan(){let b=Array.from({length:12},()=>[]);for(const r of s.recurring){let amount=safeNum(r.amount);if(!amount)continue;let f=r.freq||'monthly',step=({monthly:1,twice:1,thrice:1,quarterly:3,semi:6,annual:12})[f]||1,start=Math.max(1,Math.min(12,Number(r.start)||1)),dates=String(r.dates||'15').split(/[\s,;]+/).map(Number).filter(x=>x>=1&&x<=31).slice(0,10);if(!dates.length)dates=[15];for(let m=start-1;m<12;m+=step)for(const d of dates)b[m].push({day:Math.min(d,numdays(m)),amount,recurring:true});}
  for(const r of s.oneoff){let m=Math.trunc(Number(r.month))-1;if(m<0||m>=12)continue;let amount=safeNum(r.amount);if(amount)b[m].push({day:Math.min(31,Math.max(1,Number(r.day)||15)),amount,recurring:false});}
  return b;
}
const brackets=[[2400000,.13],[5000000,.15],[20000000,.18],[50000000,.20],[Infinity,.22]];
function tax(total){let left=Math.max(0,total),prev=0,result=0;for(let [limit,rate] of brackets){let portion=Math.min(left,limit-prev);if(portion>0)result+=portion*rate;left-=portion;if(left<=0)break;prev=limit;}return Math.round(result);}
const segmentsForSet = planner.partsFor;
const periodRestRuns = (selection) => collectRestPeriods(days, selection);
const has14 = (selection) => planner.has14(segmentsForSet(selection), s);

function monthModel(selection = selectedSet(), bonuses = makeBonusPlan()) {
    const periods = segmentsForSet(selection);
    const startsByMonth = Array.from({ length: 12 }, () => []);
    const dailyPay = new Map();
    for (const part of periods) startsByMonth[part.items[0].m].push(part);

    const previous = Array.from({ length: 12 }, () => ({
        base: s.salary + s.history, den: 29.3,
    }));
    const months = [];
    let cumBefore = 0;
    let cumWith = 0;
    let bonusTotal = 0;
    for (let m = 0; m < 12; m++) {
        const b = bonuses[m].reduce((sum, item) => sum + item.amount, 0);
        bonusTotal += b;
        const chosen = monthDays[m].filter((day) => selection.has(day.key));
        const chosenWork = chosen.filter((day) => day.work).length;
        const baseSalary = s.salary * (1 - chosenWork / workCounts[m]);
        const rolling = previous.slice(-12);
        const den = rolling.reduce((sum, month) => sum + month.den, 0);
        const average = den > 0
            ? rolling.reduce((sum, month) => sum + month.base, 0) / den
            : s.salary / 29.3;
        // Одна ставка на всю часть отпуска, даже если она переходит на следующий месяц.
        for (const part of startsByMonth[m]) {
            for (const day of part.items) dailyPay.set(day.key, average);
        }
        const vacationPay = chosen.reduce((sum, day) => sum + dailyPay.get(day.key), 0);
        const withGross = baseSalary + b + vacationPay;
        const baseline = s.salary + b;
        const taxBefore = tax(cumBefore + baseline) - tax(cumBefore);
        const taxWith = tax(cumWith + withGross) - tax(cumWith);
        cumBefore += baseline;
        cumWith += withGross;
        months.push({
            m, work: workCounts[m], off: restCounts[m], selected: chosen.length,
            chosenWork, bonus: b, bonusEntries: bonuses[m], salary: baseSalary,
            baseSalary: s.salary, average, vacationPay, baseline, withGross,
            baselineNet: baseline - taxBefore, net: withGross - taxWith, taxWith,
            taxBefore, workday: s.salary / workCounts[m],
        });
        previous.push({
            base: baseSalary + b,
            den: 29.3 * (numdays(m) - chosen.length) / numdays(m),
        });
    }
    const grossYear = s.salary * 12 + bonusTotal;
    const baseNet = grossYear - tax(grossYear);
    const withYear = months.reduce((sum, month) => sum + month.withGross, 0);
    const withNet = months.reduce((sum, month) => sum + month.net, 0);
    return {
        months, grossYear, bonusTotal, baseNet, withYear, withNet,
        difference: withNet - baseNet, periods, runs: periodRestRuns(selection),
        selected: selection, dailyPay,
    };
}
function summary(){data=monthModel();}
function setText(id,t){el(id).textContent=t;}
function renderTotals(){setText('grossYear',fmtMoney(data.grossYear));setText('netYear',fmtMoney(data.baseNet));setText('leaveNetYear',fmtMoney(data.withNet));setText('grossNote',data.bonusTotal?'Включая премии: '+fmtMoney(data.bonusTotal):'Оклад за 12 месяцев · без премий');setText('leaveNetNote',`${data.selected.size} отпускных дн. · отпускные ${fmtMoney(data.months.reduce((a,x)=>a+x.vacationPay,0))}`);let diff=data.difference;el('difference').className='metric-num '+(diff>1?'plus':diff< -1?'minus':'');setText('difference',(diff>=0?'+':'−')+fmtMoney(Math.abs(diff)));}
function renderStats() {
    const used = data.selected.size;
    const budget = s.budget;
    const restDays = data.runs.reduce((sum, run) => sum + run.len, 0);
    const remaining = Math.max(0, budget - used);
    setText('budgetText', `${used} / ${budget}`);
    const summaryText = `Использовано ${used} из ${budget} дн. · ${restDays} дн. отдыха`;
    if (el('planSummaryText').textContent !== summaryText) setText('planSummaryText', summaryText);
    el('progressFill').style.width = `${budget ? Math.min(100, 100 * used / budget) : 0}%`;
    el('selectionStats').innerHTML =
        `<span class="pill">Вручную: ${s.manual.length}</span>` +
        `<span class="pill">Подобрано: ${s.auto.length}</span>` +
        `<span class="pill">Осталось: ${remaining}</span>`;

    const fourteen = has14(data.selected);
    const legalStatus = s.past14 ? '14-дневная часть уже использована.'
        : fourteen ? '14-дневная часть есть в плане.'
        : budget ? 'Нужна непрерывная часть из 14 отпускных дней.' : 'Бюджет — 0 дней.';
    setText('activeRules', `Между периодами: ${s.minGap} ${s.gapUnit === 'working' ? 'рабочих' : 'календарных'} дн. · Минимум в части: ${s.minPart} дн. ${legalStatus}`);
    const issue = planner.manualProblem(s) || plannerError;
    const weekendOnly = data.periods.some((part) => part.items.every((day) => day.off));
    const messages = [issue || plannerNotice, legalStatus];
    if (weekendOnly) messages.push('Есть отпускная часть только на выходных.');
    if (remaining) messages.push(`Не распределено: ${remaining} дн.`);
    const bypassed = s.manual.filter(isBlocked).length;
    if (bypassed) messages.push(`Ручных дней в исключённых периодах: ${bypassed}.`);
    const hint = el('legalHint');
    const text = messages.filter(Boolean).join(' ');
    if (hint.textContent !== text) hint.textContent = text;
    hint.className = 'hint-state ' +
        (issue || weekendOnly || (budget && !s.past14 && !fourteen) ? 'warn' : 'good');
    const calendarStatus = el('calendarStatus');
    const calendarMessage = issue || plannerNotice;
    if (calendarStatus.textContent !== calendarMessage) calendarStatus.textContent = calendarMessage;
    calendarStatus.hidden = !calendarMessage;
    calendarStatus.classList.toggle('warn', Boolean(issue));
}
function renderMonths(){let bonusDates=Array.from({length:12},(_,m)=>new Set(data.months[m].bonusEntries.map(b=>b.day)));const html=MONTHS.map((name,m)=>{let month=monthDays[m],gap=(month[0].dow+6)%7,chosen=month.filter(d=>data.selected.has(d.key)).length,mm=data.months[m];let grid='<div class="days">'+Array.from({length:gap},()=>'<span class="day blank"></span>').join('')+month.map(d=>{let st=status(d.key),classList=['day',d.holiday?'holiday':d.off?'off':'',d.shortened?'short':'',bonusDates[m].has(d.d)?'bonusday':'',st?'selected-'+st:'',s.avoided.includes(d.key)?'avoided':'',isBlocked(d.key)?'blocked':''].filter(Boolean).join(' ');let title=`${d.formatted} — ${d.label}`+(d.shortened?' · сокращённый на 1 час':'')+(bonusDates[m].has(d.d)?' · премия':'')+(st?` · отпуск (${st==='manual'?'ручной':'пресет'})`:'')+(isBlocked(d.key)?' · не выбирать автоматически':'');return `<button type="button" class="${classList}" data-date="${d.key}" title="${escapeAttr(title)}" aria-label="${escapeAttr(title)}" aria-pressed="${st?'true':'false'}">${d.d}</button>`;}).join('')+'</div>';
return `<section class="month${s.blockedMonths.includes(m)?' blocked-month':''}" aria-label="${name} 2027"><div class="month-head"><h3>${name}</h3><span class="month-tag">${chosen?chosen+' дн. отпуска':'2027'}</span></div><div class="month-overview">${mm.work} рабочих · ${mm.off} выходных и праздников</div><div class="weekdays">${WD.map(d=>`<span>${d}</span>`).join('')}</div>${grid}<div class="month-bottom"><div class="month-kpi"><small>Рабочий день · гросс</small><strong>${fmtMoney(mm.workday)}</strong></div><div class="month-kpi"><small>Отпускной день при старте в этом месяце</small><strong>${fmtMoney(mm.average)}</strong></div><div class="month-income"><span>На руки с отпуском</span><strong>${fmtMoney(mm.net)}</strong></div></div></section>`;}).join('');const calendar = el('months');
    const focusedDate = document.activeElement?.dataset?.date;
    calendar.innerHTML = html;
    if (focusedDate && byKey.has(focusedDate)) {
        calendar.querySelector(`[data-date="${focusedDate}"]`)?.focus({ preventScroll: true });
    }
}
function renderPeriods(){if(!data.runs.length){el('periods').innerHTML='<p class="help">Пока отпускные дни не выбраны.</p>';return;}el('periods').innerHTML=data.runs.map((run,i)=>{const start=byKey.get(run.start).i,end=byKey.get(run.end).i,leaveDays=days.slice(start,end+1).filter(d=>data.selected.has(d.key)),parts=segmentsForSet(new Set(leaveDays.map(d=>d.key))),pay=leaveDays.reduce((sum,d)=>sum+data.dailyPay.get(d.key),0),dateRange=run.start===run.end?humanDate(run.start):`${humanDate(run.start)} — ${humanDate(run.end)}`,firstLeave=leaveDays[0],advance=new Date(Date.UTC(YEAR,firstLeave.m,firstLeave.d-4)),earliest=`${pad(advance.getUTCDate())}.${pad(advance.getUTCMonth()+1)}.${advance.getUTCFullYear()}`;return `<div class="period"><div><strong>${i+1}. ${dateRange}</strong><small>${leaveDays.length} отпускных дн. · ${run.len} дней отдыха${parts.length>1?` · ${parts.length} части отпуска`:''}</small><small>Отпускные — ориентир не позднее ${earliest}</small></div><div class="period-price">${fmtMoney(pay)}<small>гросс</small></div></div>`;}).join('');}
function humanDate(key){let [y,m,d]=key.split('-').map(Number);return `${d} ${SHORT[m-1]}`;}
function renderPrintPeriods() {
    const formatDate = (key) => {
        const [, month, day] = key.split('-');
        return `${day}.${month}`;
    };
    const { runs } = data;
    el('printRestPeriods').hidden = runs.length === 0;
    el('vacationCalendar').dataset.printDensity = runs.length > 40
        ? 'dense' : runs.length > 9 ? 'compact' : 'normal';
    el('printRestList').innerHTML = runs.map(({ start, end, len }) => {
        const dates = start === end ? formatDate(start) : `${formatDate(start)}–${formatDate(end)}`;
        return `<li><strong>${dates}</strong> · ${len} дн.</li>`;
    }).join('');
}
function renderMonthly() {
    const salary = data.months.reduce((sum, month) => sum + month.salary, 0);
    const vacationPay = data.months.reduce((sum, month) => sum + month.vacationPay, 0);
    el('monthlyReport').innerHTML = `
        <table class="monthly-table" aria-label="Доход по месяцам">
            <thead><tr><th scope="col">Месяц</th><th scope="col">Отпуск</th>
            <th scope="col">Зарплата до НДФЛ</th><th scope="col">Отпускные до НДФЛ</th>
            <th scope="col">Премии до НДФЛ</th><th scope="col">На руки</th></tr></thead>
            <tbody>${data.months.map((month) => `<tr><td>${MONTHS[month.m]}</td>
                <td>${month.selected} дн.</td><td>${fmtPlain(month.salary)}</td>
                <td>${fmtPlain(month.vacationPay)}</td><td>${fmtPlain(month.bonus)}</td>
                <td><b>${fmtPlain(month.net)}</b></td></tr>`).join('')}</tbody>
            <tfoot><tr><td>Год</td><td>${data.selected.size} дн.</td>
            <td>${fmtMoney(salary)}</td><td>${fmtMoney(vacationPay)}</td>
            <td>${fmtMoney(data.bonusTotal)}</td><td>${fmtMoney(data.withNet)}</td></tr></tfoot>
        </table>`;
}
function renderExample() {
    if (!inExample) return;

    const rest = el('exampleRest');
    rest.hidden = showExampleComparison || !data.runs.length;
    if (!rest.hidden) {
        rest.textContent = data.runs.map((run) => {
            const start = byKey.get(run.start).formatted;
            const end = byKey.get(run.end).formatted;
            const dates = start === end ? start : `с ${start} по ${end}`;
            return `${run.len} дн. отдыха ${dates} за ${run.leaves} отпускных дн.`;
        }).join(' ');
    }

    const bonuses = showExampleComparison ? makeBonusPlan() : null;
    const rows = showExampleComparison
        ? exampleComparison.map((key) => {
            const plan = examplePlans[key];
            const { months } = monthModel(new Set(exampleDates(plan)), bonuses);
            const label = `<a href="?example=${key}">${plan.title}</a>`;
            return { label, month: months[plan.month] };
        })
        : data.months.filter((month) => month.selected).map((month) => ({
            label: MONTHS[month.m], month,
        }));

    el('exampleValues').innerHTML = rows.length ? `
        <table class="monthly-table" aria-label="Начисления до НДФЛ">
            <thead><tr><th scope="col">${showExampleComparison ? 'Даты отпуска' : 'Месяц'}</th>
            <th scope="col">Отпускные</th><th scope="col">Доход с отпуском</th>
            <th scope="col">Разница с обычным месяцем</th></tr></thead>
            <tbody>${rows.map(({ label, month }) => {
                const difference = month.withGross - month.baseline;
                const rounded = Math.round(difference);
                const sign = rounded < 0 ? '−' : rounded > 0 ? '+' : '';
                return `<tr><td>${label}</td><td>${fmtMoney(month.vacationPay)}</td>
                    <td>${fmtMoney(month.withGross)}</td>
                    <td>${sign}${fmtMoney(Math.abs(rounded))}</td></tr>`;
            }).join('')}</tbody>
        </table>` : '';
}
function escapeAttr(st){return String(st).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function updateFourDayPlan() {
    fourDayResult = null;
    if (!fourDayDraft) return;
    const { days: weekdays, from, to } = fourDayDraft;
    fourDayResult = planner.fourDayPlan(s, {
        dows: weekdays.map((weekday) => fourDayWeekdays[weekday]), from, to,
    });
}

function showFourDayResult(message, warn = false) {
    const result = el('fourDayResult');
    if (result.textContent !== message) result.textContent = message;
    result.classList.toggle('warn', warn);
}

function renderFourDay() {
    const result = fourDayResult;
    const hasDates = Boolean(result?.required);
    el('fourDayLinks').hidden = !hasDates;
    if (!result) {
        showFourDayResult('');
        return;
    }
    const { from, to } = fourDayDraft;
    const range = from === to
        ? MONTHS[from - 1]
        : `${MONTHS[from - 1]}–${MONTHS[to - 1].toLowerCase()}`;
    const existing = result.existing.length;
    const messages = [`${range}. Отпускных дней по графику: ${result.required}.`];
    if (existing) messages.push(`Из них уже выбрано вручную: ${existing}.`);
    if (result.excluded) messages.push(`Нерабочих дат пропущено: ${result.excluded}.`);
    if (s.auto.length) messages.push('При применении автодаты будут сброшены.');
    if (!result.fits) {
        messages.push(`В бюджет поместятся первые ${result.appliedDates.length} дн. по графику. Прежний ручной план будет заменён.`);
    } else if (result.needsManualReset) {
        messages.push('Текущий ручной план будет заменён графиком, чтобы он поместился в бюджет.');
    }
    if (hasDates) {
        const current = data;
        const preview = monthModel(new Set(result.manualAfter));
        const periodNet = (model) => model.months.slice(from - 1, to)
            .reduce((sum, month) => sum + month.net, 0);
        const net = periodNet(preview);
        const formatChange = (value) => {
            const rounded = Math.round(value);
            const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
            return sign + fmtMoney(Math.abs(rounded));
        };
        const periodChange = formatChange(net - periodNet(current));
        const yearChange = formatChange(preview.withNet - current.withNet);
        messages.push(
            `Если применить даты вручную, на руки за этот период ${fmtMoney(net)}. ` +
            `По сравнению с текущим планом за период ${periodChange}, за год ${yearChange}.`,
        );
    }
    messages.push('Нажмите «Применить как ручные даты», чтобы отметить их в календаре.');
    showFourDayResult(messages.join(' '), !result.fits);
}

function renderAll() {
    updateFourDayPlan();
    summary();
    renderTotals();
    renderStats();
    renderMonths();
    renderPeriods();
    renderPrintPeriods();
    renderMonthly();
    renderExample();
    renderFourDay();
    persist();
}
function scheduleRender(){if(renderPending)return;renderPending=true;requestAnimationFrame(()=>{renderPending=false;renderAll();});}
function toast(message){let e=el('toast');e.textContent=message;e.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('visible'),3100);}
function renderWeekendControls() {
    const custom = s.weekendRule === 'custom';
    el('weekendMinimum').hidden = !custom;
    el('minWeekendDays').disabled = !custom;
}

function setControls() {
    for (const id of ruleControlIds) el(id).value = s[id];
    el('past14').checked = s.past14;
    renderWeekendControls();
    el('bonusesPanel').open = Boolean(s.history || s.recurring.length || s.oneoff.length);
}
function invalidateComparison() {
    if (!alternativePlans) return;
    alternativePlans = null;
    el('alternativePlans').textContent = 'Условия изменились. Сравните варианты заново.';
}

function planChanged(recheckAuto = false) {
    invalidateComparison();
    resetPlanSearch();
    plannerError = '';
    plannerNotice = '';
    if (recheckAuto) {
        const previous = s.auto.length;
        s.auto = planner.retainedAuto(s);
        const removed = previous - s.auto.length;
        if (removed) {
            plannerNotice = `Убрано ${removed} автодн., которые больше не подходят под условия.`;
        }
    }
    scheduleRender();
}

const numericLimits = {
    salary: [0, 1e9], budget: [0, 120], history: [0, 1e8],
    minGap: [0, 365], maxRestDays: [1, 365], minPart: [1, 120],
    minParts: [1, 20], maxParts: [1, 20], minWeekendDays: [0, 14],
};

const ruleControlIds = [
    ...Object.keys(numericLimits), 'gapUnit', 'workYearStart', 'weekendPolicy', 'weekendRule',
];

function updateRule(id) {
    const control = el(id);
    control.addEventListener('change', () => {
        let value = control.value;
        const bounds = numericLimits[id];
        if (bounds && value !== '' && Number.isFinite(Number(value))) {
            value = Math.max(bounds[0], Math.min(bounds[1], Number(value)));
            if (id !== 'salary' && id !== 'history') value = Math.trunc(value);
        } else if (bounds || (id === 'workYearStart' && !validWorkYearStart(value))) {
            control.value = s[id];
            if (id === 'workYearStart') toast('Укажите дату начала рабочего года.');
            return;
        }
        control.value = value;
        if (s[id] === value) return;
        s[id] = value;
        if (id === 'minPart') s.minPartConfigured = true;
        if (id === 'minGap' || id === 'gapUnit') s.gapConfigured = true;
        if (id === 'minParts' && s.minParts > s.maxParts) {
            s.maxParts = s.minParts;
            el('maxParts').value = s.maxParts;
        }
        if (id === 'maxParts' && s.maxParts < s.minParts) {
            s.minParts = s.maxParts;
            el('minParts').value = s.minParts;
        }
        if (id === 'weekendRule') renderWeekendControls();
        planChanged(id !== 'salary' && id !== 'history');
    });
}

for (const id of ruleControlIds) updateRule(id);

el('past14').addEventListener('change', (event) => {
    s.past14 = event.target.checked;
    planChanged();
});
const selectOptions=[['monthly','Каждый месяц'],['quarterly','Раз в квартал'],['semi','Раз в полгода'],['annual','Раз в год']];
function makeSelect(opts,val){return opts.map(([v,t])=>`<option value="${v}"${String(v)===String(val)?' selected':''}>${t}</option>`).join('');}
function renderBonusRules() {
    const monthOptions = MONTHS.map((month, index) => [index + 1, month]);
    el('recurringRules').innerHTML = s.recurring.map((rule, index) => {
        const prefix = `recurring-${index}`;
        const key = escapeAttr(rule.id);
        const frequency = ['twice', 'thrice'].includes(rule.freq) ? 'monthly' : rule.freq;
        return `<div class="rule">
            <div class="rule-head">
                <b>Регулярная премия ${index + 1}</b>
                <button aria-label="Удалить регулярную премию ${index + 1}" class="remove" data-remove="recurring" data-id="${key}">×</button>
            </div>
            <div class="compact-grid">
                <div><label class="tiny-label" for="${prefix}-frequency">Как часто</label>
                    <select class="compact-select" id="${prefix}-frequency" data-kind="recurring" data-field="freq" data-id="${key}">${makeSelect(selectOptions, frequency)}</select></div>
                <div><label class="tiny-label" for="${prefix}-amount">Сумма одной выплаты, ₽</label>
                    <input class="compact-input" id="${prefix}-amount" type="number" inputmode="numeric" min="0" step="1000" value="${Number(rule.amount) || ''}" data-kind="recurring" data-field="amount" data-id="${key}"></div>
            </div>
            <div class="compact-grid" style="margin-top:8px">
                <div><label class="tiny-label" for="${prefix}-dates">Числа месяца через запятую</label>
                    <input class="compact-input" id="${prefix}-dates" type="text" maxlength="40" placeholder="10, 25" value="${escapeAttr(rule.dates || '15')}" data-kind="recurring" data-field="dates" data-id="${key}"></div>
                <div><label class="tiny-label" for="${prefix}-start">Первый месяц выплаты</label>
                    <select class="compact-select" id="${prefix}-start" data-kind="recurring" data-field="start" data-id="${key}">${makeSelect(monthOptions, rule.start || 1)}</select></div>
            </div>
        </div>`;
    }).join('');
    el('oneoffRules').innerHTML = s.oneoff.map((rule, index) => {
        const prefix = `oneoff-${index}`;
        const key = escapeAttr(rule.id);
        return `<div class="rule">
            <div class="rule-head">
                <b>Разовая премия ${index + 1}</b>
                <button aria-label="Удалить разовую премию ${index + 1}" class="remove" data-remove="oneoff" data-id="${key}">×</button>
            </div>
            <div class="compact-grid three">
                <div><label class="tiny-label" for="${prefix}-month">Месяц</label>
                    <select class="compact-select" id="${prefix}-month" data-kind="oneoff" data-field="month" data-id="${key}">${makeSelect(monthOptions, rule.month)}</select></div>
                <div><label class="tiny-label" for="${prefix}-day">Число</label>
                    <input class="compact-input" id="${prefix}-day" min="1" max="31" type="number" inputmode="numeric" value="${Number(rule.day) || 15}" data-kind="oneoff" data-field="day" data-id="${key}"></div>
                <div><label class="tiny-label" for="${prefix}-amount">Сумма, ₽</label>
                    <input class="compact-input" id="${prefix}-amount" min="0" step="1000" type="number" inputmode="numeric" value="${Number(rule.amount) || ''}" data-kind="oneoff" data-field="amount" data-id="${key}"></div>
            </div>
        </div>`;
    }).join('');
}
el('addRecurring').addEventListener('click', () => {
    s.recurring.push({ id: id(), amount: 0, freq: 'monthly', dates: '15', start: 1 });
    renderBonusRules();
    el(`recurring-${s.recurring.length - 1}-amount`).focus();
    planChanged();
});
el('addOneoff').addEventListener('click', () => {
    s.oneoff.push({ id: id(), month: 12, day: 25, amount: 0 });
    renderBonusRules();
    el(`oneoff-${s.oneoff.length - 1}-amount`).focus();
    planChanged();
});
for(let container of ['recurringRules','oneoffRules']){el(container).addEventListener('click',e=>{let btn=e.target.closest('[data-remove]');if(!btn)return;let kind=btn.dataset.remove;s[kind]=s[kind].filter(x=>x.id!==btn.dataset.id);renderBonusRules();planChanged();});el(container).addEventListener('change',e=>{let t=e.target;if(!t.dataset.kind)return;let obj=s[t.dataset.kind].find(x=>x.id===t.dataset.id);if(!obj)return;obj[t.dataset.field]=['amount','start','day','month'].includes(t.dataset.field)?Number(t.value):t.value;planChanged();});el(container).addEventListener('input',e=>{let t=e.target;if(!t.dataset.kind||!['amount','dates','day'].includes(t.dataset.field))return;let obj=s[t.dataset.kind].find(x=>x.id===t.dataset.id);if(!obj)return;obj[t.dataset.field]=t.dataset.field==='dates'?t.value:Number(t.value);planChanged();});}
function selectManual(keys) {
    const manual = [...new Set([...s.manual, ...keys])];
    const auto = s.auto.filter((key) => !keys.includes(key));
    if (manual.length + auto.length > s.budget) {
        toast(`Ручной выбор займёт ${manual.length + auto.length} дн. при бюджете ${s.budget}.`);
        return false;
    }
    const additions = new Set(keys);
    s.manual = manual;
    s.auto = auto;
    s.avoided = s.avoided.filter((key) => !additions.has(key));
    planChanged(true);
    return true;
}

function toggleDay(key, force) {
    const day = byKey.get(key);
    if (!day) return;
    if (day.holiday) {
        toast(`Это праздник: ${day.label}. Он не расходует отпускные дни.`);
        return;
    }
    const current = status(key);
    if (force ?? !current) {
        selectManual([key]);
    } else {
        s.manual = s.manual.filter((item) => item !== key);
        s.auto = s.auto.filter((item) => item !== key);
        if (current === 'auto' && !s.avoided.includes(key)) {
            s.avoided.push(key);
        }
        planChanged(true);
    }
}

el('showPeriods').addEventListener('click', () => {
    const periods = el('periodList');
    periods.open = true;
    periods.scrollIntoView({ block: 'start' });
    periods.querySelector('summary').focus({ preventScroll: true });
});

el('rangeForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const from = byKey.get(el('rangeFrom').value);
    const to = byKey.get(el('rangeTo').value);
    if (!from || !to || from.i > to.i) {
        setText('rangeStatus', 'Укажите начало и конец диапазона в 2027 году.');
        return;
    }
    const keys = days.slice(from.i, to.i + 1).filter((day) => !day.holiday).map((day) => day.key);
    if (!keys.length) {
        setText('rangeStatus', 'В этом диапазоне только праздники.');
        return;
    }
    const added = keys.filter((key) => !s.manual.includes(key)).length;
    const applied = selectManual(keys);
    setText('rangeStatus', applied
        ? `${humanDate(from.key)} — ${humanDate(to.key)}. Добавлено вручную: ${added} дн.`
        : 'Диапазон превышает бюджет. Выберите меньше дней или увеличьте бюджет.');
});
// Долгое нажатие + движение пальцем или мышью, обычное нажатие = переключение.
const board=el('months');let pointerGesture=null;
board.addEventListener('pointerdown',e=>{let btn=e.target.closest('button[data-date]');if(!btn||e.button>0)return;e.preventDefault();let key=btn.dataset.date,day=byKey.get(key);if(!day)return;let g={id:e.pointerId,at:Date.now(),key,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,dragging:false,cancelled:false,paint:!status(key),visited:new Set(),timer:null};pointerGesture=g;g.timer=setTimeout(()=>{if(pointerGesture!==g||g.cancelled)return;g.dragging=true;document.body.style.userSelect='none';paintAt(g,key);},360);});
function paintAt(g,key){if(g.visited.has(key))return;g.visited.add(key);toggleDay(key,g.paint);}
window.addEventListener('pointermove',e=>{let g=pointerGesture;if(!g||e.pointerId!==g.id)return;g.x=e.clientX;g.y=e.clientY;if(!g.dragging){if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)>12){g.cancelled=true;clearTimeout(g.timer);}return;}e.preventDefault();let btn=document.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-date]');if(btn)paintAt(g,btn.dataset.date);},{passive:false});
window.addEventListener('touchmove',e=>{if(pointerGesture?.dragging&&e.cancelable)e.preventDefault();},{passive:false});
function finishPointer(e){let g=pointerGesture;if(!g||(e&&e.pointerId!==g.id))return;clearTimeout(g.timer);pointerGesture=null;document.body.style.userSelect='';if(!g.cancelled&&!g.dragging)toggleDay(g.key);else if(g.dragging)toast(`Выделено в проходе: ${g.visited.size} дн.`);}
window.addEventListener('pointerup',finishPointer);window.addEventListener('pointercancel',e=>{let g=pointerGesture;if(g){clearTimeout(g.timer);pointerGesture=null;document.body.style.userSelect='';}});
board.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-date]');
    if (button && event.detail === 0) toggleDay(button.dataset.date);
});
el('prefTabs').addEventListener('click', (event) => {
    const button = event.target.closest('[data-pref]');
    if (!button || s.preference === button.dataset.pref) return;
    s.preference = button.dataset.pref;
    renderRestrictions();
    planChanged();
});

el('monthRules').innerHTML = MONTHS.map((month, index) => `
    <div>
        <label class="tiny-label" for="month-rule-${index}">${month}</label>
        <select class="compact-select" id="month-rule-${index}" data-month-rule="${index}">
            ${makeSelect(monthRuleOptions, monthRuleFor(index))}
        </select>
    </div>`).join('');
el('monthRules').addEventListener('change', (event) => {
    const control = event.target.closest('[data-month-rule]');
    if (!control) return;
    const index = Number(control.dataset.monthRule);
    for (const [rule] of monthRuleOptions.slice(1)) {
        s[rule] = s[rule].filter((month) => month !== index);
        if (control.value === rule) s[rule].push(index);
    }
    renderRestrictions();
    planChanged(control.value === 'blockedMonths');
});

el('addBlocked').addEventListener('click', () => {
    const from = el('blockFrom').value;
    const to = el('blockTo').value;
    if (!byKey.has(from) || !byKey.has(to) || from > to) {
        toast('Выберите корректные даты внутри 2027 года');
        return;
    }
    if (s.blockedRanges.length >= 50) {
        toast('Можно добавить не более 50 периодов');
        return;
    }
    if (s.blockedRanges.some((range) => range.from === from && range.to === to)) return;
    s.blockedRanges.push({ id: id(), from, to });
    el('blockFrom').value = '';
    el('blockTo').value = '';
    renderRestrictions();
    planChanged(true);
});
el('blockedRanges').addEventListener('click', (event) => {
    const button = event.target.closest('[data-unblock]');
    if (!button) return;
    s.blockedRanges = s.blockedRanges.filter((range) => range.id !== button.dataset.unblock);
    renderRestrictions();
    planChanged();
});
el('clearBlocked').addEventListener('click', () => {
    s.blockedMonths = [];
    s.blockedRanges = [];
    for (const control of el('monthRules').querySelectorAll('[data-month-rule]')) {
        control.value = monthRuleFor(Number(control.dataset.monthRule));
    }
    renderRestrictions();
    planChanged();
    toast('Исключения дат и месяцев сняты');
});
const styleLabels = {
    rest: 'Максимум отдыха',
    money: 'Больше денег',
    balanced: 'Сбалансированный',
};

function planningInput() {
    const error = planner.manualProblem(s);
    if (error) return { error };
    const manual = new Set(s.manual);
    const options = planner.solverOptions(s, segmentsForSet(manual));
    const bonuses = makeBonusPlan();
    const baseline = monthModel(manual, bonuses);
    const unit = Math.max(1, (s.salary + s.history) / 29.3, ...baseline.months.map((m) => m.average));
    const summerWeights = [-1.7, -1.4, -.3, .1, .9, 3.3, 4.3, 4.3, 1.3, .2, -.7, -1.2];
    const candidates = planner.candidatesFor(s).map((candidate) => {
        let estimatedNet = 0;
        let preference = 0;
        for (const part of candidate.parts) {
            const rate = baseline.months[part.items[0].m].average;
            for (const day of part.items) {
                estimatedNet += rate - (day.work ? s.salary / workCounts[day.m] : 0);
                if (s.preferredMonths.includes(day.m)) preference += 1.8;
                if (s.avoidedMonths.includes(day.m)) preference -= 1.8;
                if (s.preference === 'summer') preference += summerWeights[day.m] / 10;
            }
            if (s.weekendPolicy === 'discourage' && part.items.every((day) => day.work)) {
                preference -= Math.max(.1, part.items.length * .03);
            }
        }
        if (s.preference === 'holidays') {
            const rest = days.slice(candidate.restStartIndex, candidate.restEndIndex + 1);
            preference += rest.filter((day) => day.holiday || day.isTransferredDayOff).length * 1.25;
        }
        return { ...candidate, estimatedNet: estimatedNet / unit, preference };
    });
    return { manual, options, candidates, bonuses };
}

function spreadScore(plan) {
    const totalParts = plan.reduce((sum, candidate) => sum + candidate.partCount, 0);
    let parts = 0;
    return plan.reduce((score, candidate) => {
        parts += candidate.partCount;
        const position = (candidate.centerIndex + .5) / days.length;
        return score - (position - (parts - .5) / totalParts) ** 2;
    }, 0);
}

function keysFor(plan) {
    return plan.flatMap((candidate) => candidate.leaveKeys).sort();
}

function improveMoneyPlan(input, initialPlans, excludedSelections) {
    const { candidates, options, bonuses, manual } = input;
    const evaluate = (plan) => {
        const model = monthModel(new Set([...manual, ...keysFor(plan)]), bonuses);
        const preference = plan.reduce((sum, candidate) => sum + candidate.preference, 0);
        return {
            net: model.withNet,
            preference: s.preference === 'spread' ? spreadScore(plan) : preference,
        };
    };
    const better = (score, best) => score.net > best.net + .005 ||
        (Math.abs(score.net - best.net) <= .005 && score.preference > best.preference);
    let best = initialPlans[0];
    let bestScore = evaluate(best);
    const used = keysFor(best).length;
    for (const plan of initialPlans.slice(1)) {
        const keys = keysFor(plan);
        if (keys.length !== used || excludedSelections.has(keys.join(','))) continue;
        const score = evaluate(plan);
        if (better(score, bestScore)) {
            best = plan;
            bestScore = score;
        }
    }

    // Пересчитываем доход по полной модели для замен отдельных периодов.
    // Число частей и расход бюджета при такой замене сохраняются.
    for (let pass = 0; pass < 2; pass++) {
        const current = best;
        for (const replaced of current) {
            const others = current.filter((candidate) => candidate !== replaced);
            const needs14 = options.requires14 && !options.hasCompleted14DayPart &&
                !others.some((candidate) => candidate.has14DayPart);
            for (const candidate of candidates) {
                if (candidate.cost !== replaced.cost || candidate.partCount !== replaced.partCount ||
                    (needs14 && !candidate.has14DayPart)) continue;
                if (!others.every((other) => planner.compatible(candidate, other, s))) continue;
                const plan = [...others, candidate].sort((a, b) => a.restStartIndex - b.restStartIndex);
                if (excludedSelections.size && excludedSelections.has(keysFor(plan).join(','))) continue;
                const score = evaluate(plan);
                if (better(score, bestScore)) {
                    best = plan;
                    bestScore = score;
                }
            }
        }
        if (best === current) break;
    }
    return best;
}

function scoreAndSolve(style, candidates, options) {
    const scored = candidates.map((candidate) => {
        const rest = candidate.restLength;
        const money = candidate.estimatedNet;
        const preference = candidate.preference;
        const score = style === 'money' ? money + .06 * preference
            : style === 'rest' ? rest + rest ** 1.16 * .25 + preference
            : rest * .45 + rest ** 1.12 * .15 + money * .85 + preference;
        return { ...candidate, score, priority: style === 'rest' ? rest : 0 };
    });
    return optimizeIntervals(scored, options);
}

function solvePresets(styles, excludedPlans = []) {
    const input = planningInput();
    const results = new Map();
    if (input.error) {
        for (const style of styles) results.set(style, { error: input.error });
        return results;
    }
    const spread = s.preference === 'spread';
    const options = {
        ...input.options,
        excludedPlans,
        yearLength: spread ? days.length : undefined,
        spreadWeight: spread ? 16 : 0,
    };
    const excludedSelections = new Set(excludedPlans.map((plan) => keysFor(plan).join(',')));
    const unrestrictedPlans = new Map();
    function solveUnrestricted(style) {
        if (!unrestrictedPlans.has(style)) {
            unrestrictedPlans.set(style, scoreAndSolve(style, input.candidates, options));
        }
        return unrestrictedPlans.get(style);
    }
    for (const style of styles) {
        const workdaysOnly = style === 'rest';
        const needs14 = options.requires14 && !options.hasCompleted14DayPart;
        const notice = '';
        const settings = s;
        const styleOptions = workdaysOnly && needs14
            ? { ...options, minimizeOffDays: true }
            : options;
        const candidates = workdaysOnly
            ? input.candidates.filter((candidate) => {
                  const mandatoryPart = needs14
                      ? candidate.parts.find((part) => planner.has14([part], s))
                      : null;
                  return candidate.parts.every((part) => {
                      if (part.items.every((day) => day.work)) return true;
                      return part === mandatoryPart &&
                          part.items.length >= 14 &&
                          part.items.filter((day) => day.off).length <= 4;
                  });
              }).map((candidate) => ({
                  ...candidate,
                  offDays: candidate.parts
                      .reduce((sum, part) => sum + part.items.filter((day) => day.off).length, 0),
              }))
            : input.candidates;

        let error = '';
        if (styleOptions.budget < 0 || styleOptions.maxParts < 0) {
            error = 'Для обязательной части нужно оставить 14 дней и одну часть. Добавьте её вручную или увеличьте бюджет и число частей.';
        } else if (styleOptions.minParts > 0 && styleOptions.budget < s.minPart) {
            error = 'Оставшихся отпускных дней меньше минимума в части. Увеличьте бюджет или уменьшите минимум.';
        } else if (workdaysOnly && needs14 &&
            !candidates.some((candidate) => candidate.has14DayPart)) {
            error = 'Не найден обязательный период из 14 отпускных дней с максимум четырьмя выходными. Проверьте исключённые даты, месяцы и промежутки до ручных периодов.';
        } else if (!workdaysOnly && needs14 &&
            !candidates.some((candidate) => candidate.has14DayPart)) {
            error = 'Не найдено места для 14 отпускных дней подряд в заданном рабочем году. Проверьте бюджет, исключённые даты и промежутки до ручных периодов.';
        }
        if (error) {
            results.set(style, { error });
            continue;
        }

        const solved = workdaysOnly
            ? scoreAndSolve(style, candidates, styleOptions)
            : solveUnrestricted(style);
        if (solved.status !== 'optimal') {
            results.set(style, {
                error: 'Допустимый план не найден. Попробуйте увеличить доступное окно, уменьшить минимум дней в части или изменить число частей.',
            });
            continue;
        }
        let plan = solved.plan;
        if (style === 'money') {
            const otherSeeds = ['rest', 'balanced']
                .map(solveUnrestricted)
                .filter((result) => result.status === 'optimal')
                .map((result) => result.plan);
            plan = improveMoneyPlan(input, [plan, ...otherSeeds], excludedSelections);
        }
        const selected = keysFor(plan);
        error = planner.validate(settings, selected);
        results.set(style, error ? { error } : { selected, plan, notice });
    }
    return results;
}

function applyPlan({ selected, notice }, style) {
    s.auto = selected;
    plannerError = '';
    plannerNotice = selected.length
        ? `«${styleLabels[style]}». Подобрано ${selected.length} дн.`
        : 'Автоматические даты не добавлены. Ручные даты сохранены.';
    if (notice) plannerNotice = selected.length ? `${plannerNotice} ${notice}` : notice;
    scheduleRender();
    toast(plannerNotice);
}

function resetPlanSearch() {
    planSearch = null;
    el('nextPlanControls').hidden = true;
    el('nextPlan').disabled = false;
    setText('nextPlanStatus', '');
}

function startPlanSearch(solved, style) {
    resetPlanSearch();
    applyPlan(solved, style);
    if (!solved.selected.length) return;
    planSearch = { style, used: solved.selected.length, shown: [solved.plan] };
    el('nextPlanControls').hidden = false;
}

let calculationInProgress = false;
async function runWithCalculationSpinner(calculate) {
    if (calculationInProgress) return;
    calculationInProgress = true;
    const panel = el('vacationPresets');
    const status = el('calculationStatus');
    const controls = [...panel.querySelectorAll(
        '[data-preset], #compareAlternatives, #nextPlan',
    )];
    const disabled = controls.map((control) => control.disabled);
    let restoreDisabled = disabled;
    const shownAt = performance.now();
    panel.setAttribute('aria-busy', 'true');
    status.hidden = false;
    controls.forEach((control) => { control.disabled = true; });
    try {
        // Let the browser paint the status before the synchronous search starts.
        await new Promise((resolve) => window.setTimeout(resolve, 40));
        controls.forEach((control, index) => { control.disabled = disabled[index]; });
        calculate();
        for (const control of panel.querySelectorAll('[data-alternative]')) {
            if (controls.includes(control)) continue;
            controls.push(control);
            disabled.push(control.disabled);
        }
        restoreDisabled = controls.map((control) => control.disabled);
        controls.forEach((control) => { control.disabled = true; });
        const remaining = 180 - (performance.now() - shownAt);
        if (remaining > 0) {
            await new Promise((resolve) => window.setTimeout(resolve, remaining));
        }
    } finally {
        controls.forEach((control, index) => {
            control.disabled = restoreDisabled[index] ?? disabled[index];
        });
        status.hidden = true;
        panel.setAttribute('aria-busy', 'false');
        calculationInProgress = false;
    }
}

function optimize(style) {
    const solved = solvePresets([style]).get(style);
    if (!solved.error) {
        startPlanSearch(solved, style);
        return;
    }
    resetPlanSearch();
    s.auto = [];
    plannerNotice = '';
    plannerError = solved.error;
    toast(plannerError);
    scheduleRender();
}

el('nextPlan').addEventListener('click', () => runWithCalculationSpinner(() => {
    if (!planSearch) return;
    const { style, used, shown } = planSearch;
    const solved = solvePresets([style], shown).get(style);
    if (solved.error || solved.selected.length !== used) {
        setText('nextPlanStatus', 'Других вариантов с таким же числом отпускных дней не найдено.');
        el('nextPlan').disabled = true;
        return;
    }
    shown.push(solved.plan);
    applyPlan(solved, style);
    setText('nextPlanStatus', `Показан вариант № ${shown.length}.`);
}));

function showAlternativePlans() {
    alternativePlans = solvePresets(Object.keys(styleLabels));
    el('alternativePlans').innerHTML = [...alternativePlans].map(([style, solved]) => {
        const title = styleLabels[style];
        if (solved.error) {
            return `<div class="alternative-card"><strong>${title}</strong><small>${escapeAttr(solved.error)}</small></div>`;
        }
        const keys = [...s.manual, ...solved.selected];
        const model = monthModel(new Set(keys));
        const restDays = model.runs.reduce((sum, run) => sum + run.len, 0);
        const remaining = Math.max(0, s.budget - keys.length);
        const dates = (intervals) => intervals.map(({ start, end }) =>
            start === end ? humanDate(start) : `${humanDate(start)} — ${humanDate(end)}`,
        ).join(' · ');
        return `<article class="alternative-card">
            <strong>${title}</strong>
            <span>${keys.length} из ${s.budget} отпускных дн. · ${restDays} дн. отдыха · остаток ${remaining}</span>
            <small>Отпуск: ${dates(model.periods) || 'даты не выбраны'}</small>
            <small>Отдых: ${dates(model.runs) || 'даты не выбраны'}</small>
            <small>На руки за год: ${fmtMoney(model.withNet)} · разница: ${model.difference >= 0 ? '+' : '−'}${fmtMoney(Math.abs(model.difference))}</small>
            ${solved.notice ? `<small>${escapeAttr(solved.notice)}</small>` : ''}
            <button type="button" class="small-btn" data-alternative="${style}" aria-label="Применить вариант «${title}»">Применить</button>
        </article>`;
    }).join('');
}

el('compareAlternatives').addEventListener('click', () =>
    runWithCalculationSpinner(showAlternativePlans),
);
el('alternativePlans').addEventListener('click', (event) => {
    if (calculationInProgress) return;
    const style = event.target.closest('[data-alternative]')?.dataset.alternative;
    const solved = alternativePlans?.get(style);
    if (solved?.selected) startPlanSearch(solved, style);
});
for (const button of document.querySelectorAll('[data-preset]')) {
    button.addEventListener('click', () =>
        runWithCalculationSpinner(() => optimize(button.dataset.preset)),
    );
}
el('fourDayForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const fourDay = fourDayFormValue();
    if (!validFourDay(fourDay)) {
        showFourDayResult('Отметьте хотя бы один день недели и проверьте выбранный период.', true);
        return;
    }
    fourDayDraft = fourDay;
    updateFourDayPlan();
    const { appliedDates, fits, manualAfter, needsManualReset, required } = fourDayResult;
    const resetWarning = !fits
        ? `Новый график требует ${required} дн. при бюджете ${s.budget}. Прежний план будет заменён частичным графиком. `
        : needsManualReset
            ? 'Текущий ручной план будет заменён, чтобы освободить бюджет. '
            : '';
    if (!window.confirm(
        `Применение сокращённой недели сбросит все автоматические даты. ${resetWarning}Продолжить?`
    )) return;

    fourDayDraft = null;
    s.auto = [];
    s.manual = manualAfter;
    s.avoided = s.avoided.filter((key) => !appliedDates.includes(key));
    planChanged();
    if (!fits) {
        toast(`Автодаты и прежний ручной план сброшены. Применён частичный график: ${appliedDates.length} дн.`);
        return;
    }
    toast(needsManualReset
        ? `Автодаты сброшены. Старый ручной выбор заменён: ${appliedDates.length} дн.`
        : `Автодаты сброшены. Добавлено вручную: ${appliedDates.length} дн.`);
});
el('clearSelection').addEventListener('click', () => {
    s.manual = [];
    s.auto = [];
    s.avoided = [];
    fourDayDraft = null;
    planChanged();
    setText('rangeStatus', '');
    toast('Отпускные даты очищены');
});
function downloadFile(name,type,content){let blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const icsDate=key=>key.replaceAll('-','');function nextDate(key){let d=new Date(key+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return `${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;}
el('ics').addEventListener('click',()=>{if(!data.periods.length){toast('Сначала выберите дни отпуска');return;}let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vacation Planner 2027//RU','CALSCALE:GREGORIAN'];for(let [i,p] of data.periods.entries()){lines.push('BEGIN:VEVENT','UID:vacation2027-'+i+'-'+icsDate(p.start)+'@offline','DTSTAMP:20261108T000000Z','DTSTART;VALUE=DATE:'+icsDate(p.start),'DTEND;VALUE=DATE:'+icsDate(nextDate(p.end)),'SUMMARY:Отпуск','DESCRIPTION:Ежегодный оплачиваемый отпуск. '+p.items.length+' дней.','END:VEVENT');}lines.push('END:VCALENDAR');downloadFile('otpusk-2027.ics','text/calendar;charset=utf-8',lines.join('\r\n'));});
el('csv').addEventListener('click',()=>{let rows=[['Месяц','Рабочих','Выходных','Отпускных дней','Оклад гросс','Премии гросс','Отпускные гросс','Начислено гросс','НДФЛ','На руки']];for(const m of data.months)rows.push([MONTHS[m.m],m.work,m.off,m.selected,Math.round(m.salary),Math.round(m.bonus),Math.round(m.vacationPay),Math.round(m.withGross),Math.round(m.taxWith),Math.round(m.net)]);downloadFile('otpusk-2027.csv','text/csv;charset=utf-8','\ufeff'+rows.map(row=>row.join(';')).join('\r\n'));});
el('print').addEventListener('click',()=>window.print());
const summaryText=()=>`План отпуска — 2027\nОклад: ${fmtMoney(s.salary)} / мес.\nПремии за 2027: ${fmtMoney(data.bonusTotal)}\nГод без отпуска: ${fmtMoney(data.grossYear)} гросс / ${fmtMoney(data.baseNet)} на руки\nС отпуском: ${fmtMoney(data.withYear)} гросс / ${fmtMoney(data.withNet)} на руки\nРазница: ${fmtMoney(data.difference)}\nДней отпуска: ${data.selected.size} из ${s.budget}\n${data.runs.map(run=>`${humanDate(run.start)} — ${humanDate(run.end)} (${run.leaves} отпускных дн., ${run.len} дней отдыха)`).join('\n')}`;
function copy(text){if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text).then(()=>true).catch(()=>fallbackCopy(text));return Promise.resolve(fallbackCopy(text));}function fallbackCopy(text){let a=document.createElement('textarea');a.value=text;document.body.append(a);a.select();let success=document.execCommand('copy');a.remove();return success;}
el('copySummary').addEventListener('click',async()=>{let ok=await copy(summaryText());toast(ok?'Итоги скопированы':'Не удалось скопировать, выделите текст вручную');});
el('share').addEventListener('click',async()=>{let obj={...s};let json=JSON.stringify(obj),hash='#plan='+btoa(unescape(encodeURIComponent(json))),url=location.origin+location.pathname+hash;if(location.protocol==='file:'){toast('Для ссылки разместите HTML на сайте. Сейчас открыт локальный файл.');return;}if(url.length>7000){toast('План слишком большой для удобной ссылки. Используйте CSV или .ics.');return;}let ok=await copy(url);toast(ok?'Ссылка на план скопирована. Она содержит информацию о зарплате!':'Не удалось скопировать ссылку');});
setControls();renderBonusRules();renderRestrictions();
const { days: initialFourDayDays, from, to } = fourDayDraft || defaultFourDay;
const fourDayMonths = MONTHS.map((month, index) => [index + 1, month]);
const fourDayFormValue = () => normalizeFourDay({
    days: [...el('fourDayWeekdays').querySelectorAll('input:checked')].map((input) => input.value),
    from: Number(el('fourDayFrom').value),
    to: Number(el('fourDayTo').value),
});
for (const input of el('fourDayWeekdays').querySelectorAll('input')) {
    input.checked = initialFourDayDays.includes(input.value);
    input.addEventListener('change', () => {
        fourDayDraft = fourDayFormValue();
        scheduleRender();
    });
}
el('fourDayFrom').innerHTML = makeSelect(fourDayMonths, from);
el('fourDayTo').innerHTML = makeSelect(fourDayMonths, to);
for (const id of ['fourDayFrom', 'fourDayTo']) {
    el(id).addEventListener('change', () => {
        fourDayDraft = fourDayFormValue();
        scheduleRender();
    });
}
el('vacationFourDay').open = Boolean(fourDayDraft) || location.hash === '#vacationFourDay';
el('fourDayExample').hidden = !inFourDayExample;
if (inFourDayExample) {
    setText('storageHelp', 'Изменения в примере действуют до перезагрузки страницы.');
}
if (inExample) {
    setText('exampleTitle', showExampleComparison ? 'Сравнение отпусков по доходу' : `Отпуск ${examplePlan.title}`);
    setText('exampleIntro', showExampleComparison
        ? 'Суммы до НДФЛ по текущим настройкам. Откройте даты в таблице, чтобы посмотреть отдельный вариант в календаре.'
        : 'Суммы до НДФЛ по выбранным датам. Изменения в примере действуют до перезагрузки страницы.');
    setText('storageHelp', 'Изменения в примере действуют до перезагрузки страницы.');
    el('vacationExample').hidden = false;
    if (examplePlan) el('periodList').open = true;
}
const savedAutoCount = s.auto.length;
s.auto = planner.retainedAuto(s);
if (s.auto.length < savedAutoCount) {
    plannerNotice = `Из сохранённого плана убрано ${savedAutoCount - s.auto.length} автодн., нарушавших ограничения.`;
}
renderAll();
})();
