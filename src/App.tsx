import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Briefcase, CalendarDays, Camera, Check, ChevronDown, CircleCheck, Clock, Feather, HeartHandshake, LogOut, Mail, MapPin, Menu, MessageCircle, Plus, Search, Settings, ShieldCheck, Sparkles, Sunrise, Trash2, Upload, X } from 'lucide-react';
import { Book } from './lib/books';
import { Service, emptyService } from './lib/services';
import { EventItem, emptyEvent } from './lib/events';
import { supabase, isSupabaseConfigured } from './lib/supabase';

type View = 'home' | 'catalog' | 'about' | 'authors' | 'services' | 'events' | 'contact' | 'detail' | 'admin' | 'edit' | 'settings' | 'admin-services' | 'service-edit' | 'admin-events' | 'event-edit';
const BRAND = 'Arunika Sama Karya';
const LEGAL = 'CV Arunika Sama Karya';
const TAGLINE = 'Menyalakan karya, menumbuhkan makna.';
const categories = ['Semua Kategori','Fiksi','Nonfiksi','Pendidikan','Pengembangan Diri','Sastra','Anak'];
const emptyBook: Book = {id:'',title:'',author:'',category:'Fiksi',description:'',synopsis:'',isbn:'',year:'2026',pages:'',price:'',cover:'',status:'Draft',featured:false};
const navItems: [string, View][] = [['Beranda','home'],['Tentang','about'],['Buku','catalog'],['Layanan','services'],['Event','events'],['Kontak','contact']];
const adminNav: [string, View, typeof BookOpen][] = [['Katalog Buku','admin',BookOpen],['Layanan Jasa','admin-services',Briefcase],['Event','admin-events',CalendarDays]];
const pillars: [string, string, View, typeof BookOpen][] = [
 ['Penerbitan Buku','Menerbitkan karya fiksi, nonfiksi, dan pendidikan yang dirawat dengan sepenuh hati.','catalog',BookOpen],
 ['Layanan Psikologi','Asesmen, psikotes, dan konsultasi bersama psikolog untuk individu, sekolah, dan perusahaan.','services',HeartHandshake],
 ['Event & Kegiatan','Festival, lomba, dan workshop yang mempertemukan penulis, pembaca, dan komunitas.','events',CalendarDays],
];

const money = (s:string) => s ? new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(s)) : '';
const lines = (s:string) => (s||'').split('\n').map(l=>l.trim()).filter(Boolean);
const dateFmt = (s:string, opts:Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID',opts).format(new Date(s+'T00:00:00'));
const longDate: Intl.DateTimeFormatOptions = {day:'numeric',month:'long',year:'numeric'};
const formatDate = (s:string) => s ? dateFmt(s,{weekday:'long',...longDate}) : '';
const eventEnd = (ev:EventItem) => ev.end_date && ev.end_date!==ev.date ? ev.end_date : '';
const formatEventDate = (ev:EventItem) => eventEnd(ev) ? `${dateFmt(ev.date,longDate)} – ${dateFmt(ev.end_date,longDate)}` : formatDate(ev.date);
const dateBlock = (ev:EventItem) => {
 const end = eventEnd(ev), day = (s:string) => String(Number(s.slice(8)));
 if (!end) return {days: day(ev.date), sub: dateFmt(ev.date,{month:'long',year:'numeric'})};
 if (end.slice(0,7)===ev.date.slice(0,7)) return {days: `${day(ev.date)}–${day(end)}`, sub: dateFmt(ev.date,{month:'long',year:'numeric'})};
 return {days: day(ev.date), sub: `${dateFmt(ev.date,{month:'short'})} – ${dateFmt(end,{day:'numeric',month:'short',year:'numeric'})}`};
};
const eventState = (ev:EventItem, today:string) => {
 const end = ev.end_date || ev.date;
 if (today > end) return {label:'Selesai', tone:'past'};
 if (today >= ev.date) return {label:'Sedang berlangsung', tone:'live'};
 const days = Math.round((new Date(ev.date+'T00:00:00').getTime() - new Date(today+'T00:00:00').getTime()) / 86400000);
 return {label: days===1 ? 'Besok' : `${days} hari lagi`, tone:'soon'};
};

function Logo({onClick, light=false}:{onClick:()=>void; light?:boolean}) {
 return <button className={`brand${light?' brand-light':''}`} onClick={onClick} aria-label={`${BRAND}, ke beranda`}>
  <span className="brand-icon"><Sunrise size={21}/></span>
  <span className="brand-text">{BRAND}<small>Penerbitan · Layanan · Event</small></span>
 </button>;
}
function Cover({book, large=false}:{book:Book; large?:boolean}) {
 const palettes = ['cover-dawn','cover-dusk','cover-ink','cover-sand','cover-rose'];
 const ix = (book.title||'').split('').reduce((a,c)=>a+c.charCodeAt(0),0) % palettes.length;
 return <div className={`book-cover ${palettes[ix]}${large?' cover-large':''}`} style={book.cover?{backgroundImage:`url(${book.cover})`}:undefined}>
  {!book.cover && <><div className="cover-mark">ARUNIKA <span>✳</span></div><div className="cover-title">{book.title||'Judul buku'}</div><div className="cover-author">{book.author}</div><div className="cover-bottom">ARUNIKA SAMA KARYA</div></>}
 </div>;
}
const BookCard: React.FC<{book:Book; onOpen:(b:Book)=>void}> = ({book, onOpen}) => {
 return <article className="book-card">
  <button className="cover-button" onClick={()=>onOpen(book)} aria-label={`Lihat ${book.title}`}><Cover book={book}/><span className="cover-arrow"><ArrowUpRight size={18}/></span></button>
  <div className="book-meta"><span className="tag">{book.category}</span><button className="book-title" onClick={()=>onOpen(book)}>{book.title}</button><p>{book.author}</p>{book.price&&<strong className="book-price">{money(book.price)}</strong>}</div>
 </article>;
}
const ServiceCard: React.FC<{service:Service; cta:React.ReactNode}> = ({service, cta}) => {
 return <article className="service-card">
  <span className="service-icon"><HeartHandshake size={22}/></span>
  <h3>{service.name}</h3><p>{service.description}</p>
  {lines(service.details).length>0&&<ul className="check-list">{lines(service.details).map(d=><li key={d}><CircleCheck size={17}/>{d}</li>)}</ul>}
  <div className="service-foot">{service.price&&<strong>{service.price}</strong>}{cta}</div>
 </article>;
}
const EventCard: React.FC<{ev:EventItem; today:string; cta:React.ReactNode}> = ({ev, today, cta}) => {
 const st = eventState(ev,today), db = dateBlock(ev);
 return <article className={`event-card event-${st.tone}`}>
  <div className="event-date"><strong>{db.days}</strong><span>{db.sub}</span></div>
  <div className="event-body">
   <span className={`state-pill state-${st.tone}`}>{st.label}</span>
   <h3>{ev.title}</h3>
   <div className="meta-row">{ev.location&&<span><MapPin size={15}/>{ev.location}</span>}{ev.time&&<span><Clock size={15}/>{ev.time}</span>}{ev.price&&<span>{ev.price}</span>}</div>
   {lines(ev.description).map(d=><p key={d}>{d}</p>)}
   {cta}
  </div>
 </article>;
}
function PageHero({eyebrow, title, desc}:{eyebrow:string; title:React.ReactNode; desc?:string}) {
 return <section className="page-hero"><div className="section-wrap"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{desc&&<p>{desc}</p>}</div></section>;
}
function Empty({icon:Icon, title, desc}:{icon:typeof BookOpen; title:string; desc:string}) {
 return <div className="empty-state"><Icon size={30}/><h3>{title}</h3><p>{desc}</p></div>;
}

function App(){
 const [books,setBooks]=useState<Book[]>([]);
 const [services,setServices]=useState<Service[]>([]);
 const [events,setEvents]=useState<EventItem[]>([]);
 const [view,setView]=useState<View>('home');
 const [selected,setSelected]=useState<Book|null>(null);
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('Semua Kategori');
 const [mobileMenu,setMobileMenu]=useState(false);
 const [admin,setAdmin]=useState(false);
 const [loginUser,setLoginUser]=useState('');
 const [loginPass,setLoginPass]=useState('');
 const [loginError,setLoginError]=useState('');
 const [editing,setEditing]=useState<Book|null>(null);
 const [form,setForm]=useState<Book>(emptyBook);
 const [editingService,setEditingService]=useState<Service|null>(null);
 const [serviceForm,setServiceForm]=useState<Service>(emptyService);
 const [editingEvent,setEditingEvent]=useState<EventItem|null>(null);
 const [eventForm,setEventForm]=useState<EventItem>(emptyEvent);
 const [notice,setNotice]=useState('');
 const [settings,setSettings]=useState<any>({brand:BRAND,legal:LEGAL,tagline:TAGLINE,email:'',instagram:'',whatsapp:''});

 const fetchBooks=async()=>{const{data,error}=await supabase.from('books').select('*').order('created_at',{ascending:false});if(!error&&data)setBooks(data as Book[]);};
 const fetchServices=async()=>{const{data,error}=await supabase.from('services').select('*').order('created_at',{ascending:true});if(!error&&data)setServices(data as Service[]);};
 const fetchEvents=async()=>{const{data,error}=await supabase.from('events').select('*').order('date',{ascending:true});if(!error&&data)setEvents(data as EventItem[]);};
 const fetchSettings=async()=>{const{data,error}=await supabase.from('company_settings').select('*').eq('id',true).maybeSingle();if(!error&&data)setSettings((s:any)=>({...s,...data}));};
 useEffect(()=>{if(!isSupabaseConfigured)return; (async()=>{await Promise.all([fetchBooks(),fetchServices(),fetchEvents(),fetchSettings()]);supabase.auth.getSession().then(({data})=>{if(data.session)setAdmin(true);});})(); const{data:sub}=supabase.auth.onAuthStateChange((_e,s)=>{setAdmin(!!s);}); return()=>{sub.subscription.unsubscribe();};},[]);

 const today=new Date().toLocaleDateString('en-CA');
 const published=books.filter(b=>b.status==='Published');
 const filtered=useMemo(()=>published.filter(b=>(category==='Semua Kategori'||b.category===category)&&`${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(query.toLowerCase())),[books,category,query]);
 const featured=(published.some(b=>b.featured)?published.filter(b=>b.featured):published).slice(0,4);
 const publishedServices=services.filter(s=>s.status==='Published');
 const publishedEvents=events.filter(ev=>ev.status==='Published');
 const isUpcoming=(ev:EventItem)=>(ev.end_date||ev.date)>=today;
 const upcomingEvents=publishedEvents.filter(isUpcoming);
 const pastEvents=publishedEvents.filter(ev=>!isUpcoming(ev)).reverse();
 const spotlight=upcomingEvents[0];
 const isAdminView=view==='admin'||view==='admin-services'||view==='admin-events';
 const isStudio=isAdminView||view==='edit'||view==='service-edit'||view==='event-edit'||view==='settings';

 const go=(v:View)=>{setView(v);setMobileMenu(false);window.scrollTo({top:0,behavior:'smooth'});};
 const openBook=(b:Book)=>{setSelected(b);go('detail');};
 const wa=(text='')=>settings.whatsapp?`https://wa.me/${String(settings.whatsapp).replace(/\D/g,'')}${text?`?text=${encodeURIComponent(text)}`:''}`:'';
 const contactCta=(waLabel:string,fallbackLabel:string,text:string,cls='button button-sun')=>wa()
  ?<a className={cls} href={wa(text)} target="_blank" rel="noreferrer">{waLabel} <ArrowUpRight size={16}/></a>
  :<button className={cls} onClick={()=>go('contact')}>{fallbackLabel} <ArrowUpRight size={16}/></button>;
 const eventCta=(ev:EventItem)=>!isUpcoming(ev)?null:ev.link
  ?<a className="button button-sun" href={ev.link} target="_blank" rel="noreferrer">Daftar sekarang <ArrowUpRight size={16}/></a>
  :contactCta('Daftar via WhatsApp','Tanyakan event',`Halo ${BRAND}, saya ingin mendaftar ${ev.title}.`);
 const serviceCta=(s:Service)=>contactCta('Konsultasi','Tanyakan',`Halo ${BRAND}, saya ingin bertanya tentang ${s.name}.`,'button button-dark button-small');

 const startNew=()=>{setEditing(null);setForm(emptyBook);go('edit');};
 const startEdit=(b:Book)=>{setEditing(b);setForm({...b});go('edit');};
 const saveBook=async()=>{if(!form.title.trim()||!form.author.trim()){setNotice('Judul dan penulis wajib diisi.');return;}const payload={title:form.title,author:form.author,category:form.category,description:form.description,synopsis:form.synopsis,isbn:form.isbn,year:form.year,pages:form.pages,price:form.price,cover:form.cover,status:form.status,featured:form.featured};let err;if(editing){const{error}=await supabase.from('books').update(payload).eq('id',editing.id);err=error;}else{const{error}=await supabase.from('books').insert(payload);err=error;}if(err){setNotice('Gagal menyimpan: '+err.message);return;}setNotice('Data buku berhasil disimpan.');await fetchBooks();go('admin');};
 const deleteBook=async(b:Book)=>{if(confirm(`Hapus buku "${b.title}"?`)){const{error}=await supabase.from('books').delete().eq('id',b.id);if(error){setNotice('Gagal menghapus: '+error.message);return;}setNotice('Buku berhasil dihapus.');await fetchBooks();}};
 const startNewService=()=>{setEditingService(null);setServiceForm(emptyService);go('service-edit');};
 const startEditService=(s:Service)=>{setEditingService(s);setServiceForm({...s});go('service-edit');};
 const saveService=async()=>{if(!serviceForm.name.trim()){setNotice('Nama layanan wajib diisi.');return;}const payload={name:serviceForm.name,description:serviceForm.description,details:serviceForm.details,price:serviceForm.price,status:serviceForm.status};let err;if(editingService){const{error}=await supabase.from('services').update(payload).eq('id',editingService.id);err=error;}else{const{error}=await supabase.from('services').insert(payload);err=error;}if(err){setNotice('Gagal menyimpan: '+err.message);return;}setNotice('Data layanan berhasil disimpan.');await fetchServices();go('admin-services');};
 const deleteService=async(s:Service)=>{if(confirm(`Hapus layanan "${s.name}"?`)){const{error}=await supabase.from('services').delete().eq('id',s.id);if(error){setNotice('Gagal menghapus: '+error.message);return;}setNotice('Layanan berhasil dihapus.');await fetchServices();}};
 const startNewEvent=()=>{setEditingEvent(null);setEventForm(emptyEvent);go('event-edit');};
 const startEditEvent=(ev:EventItem)=>{setEditingEvent(ev);setEventForm({...ev});go('event-edit');};
 const saveEvent=async()=>{if(!eventForm.title.trim()||!eventForm.date){setNotice('Judul dan tanggal event wajib diisi.');return;}const payload={title:eventForm.title,description:eventForm.description,date:eventForm.date,end_date:eventForm.end_date||null,time:eventForm.time,location:eventForm.location,price:eventForm.price,link:eventForm.link,status:eventForm.status};let err;if(editingEvent){const{error}=await supabase.from('events').update(payload).eq('id',editingEvent.id);err=error;}else{const{error}=await supabase.from('events').insert(payload);err=error;}if(err){setNotice('Gagal menyimpan: '+err.message);return;}setNotice('Data event berhasil disimpan.');await fetchEvents();go('admin-events');};
 const deleteEvent=async(ev:EventItem)=>{if(confirm(`Hapus event "${ev.title}"?`)){const{error}=await supabase.from('events').delete().eq('id',ev.id);if(error){setNotice('Gagal menghapus: '+error.message);return;}setNotice('Event berhasil dihapus.');await fetchEvents();}};
 const toggleStatus=async(table:string,id:string,status:string,refresh:()=>Promise<void>)=>{await supabase.from(table).update({status:status==='Published'?'Draft':'Published'}).eq('id',id);await refresh();};
 const login=async()=>{const{error}=await supabase.auth.signInWithPassword({email:loginUser,password:loginPass});if(error){setLoginError(error.message);return;}setLoginError('');setLoginPass('');};
 const logout=async()=>{await supabase.auth.signOut();setAdmin(false);go('home');};
 const uploadCover=async(file?:File)=>{if(!file)return;setNotice('Mengunggah cover...');const path=`${Date.now()}-${file.name}`;const{error}=await supabase.storage.from('covers').upload(path,file,{cacheControl:'3600',upsert:false});if(error){setNotice('Gagal unggah: '+error.message);return;}const{data}=supabase.storage.from('covers').getPublicUrl(path);setForm(f=>({...f,cover:data.publicUrl}));setNotice('Cover berhasil diunggah.');};

 const noticeBar=notice&&<div className="notice-success"><Check size={16}/>{notice}<button onClick={()=>setNotice('')} aria-label="Tutup"><X size={14}/></button></div>;
 const statusPill=(status:string)=><span className={`status-pill ${status==='Published'?'status-live':'status-draft'}`}>{status}</span>;
 const rowActions=(onEdit:()=>void,onToggle:()=>void,onDelete:()=>void,status:string)=><div className="table-actions"><button title="Edit" onClick={onEdit}><Settings size={16}/></button><button title={status==='Published'?'Jadikan draft':'Publish'} onClick={onToggle}><ArrowUpRight size={16}/></button><button title="Hapus" onClick={onDelete}><Trash2 size={16}/></button></div>;

 return <div className="app-shell">
  <header className="site-header"><div className="section-wrap header-inner">
   <Logo onClick={()=>go('home')}/>
   <nav className={mobileMenu?'nav-links nav-open':'nav-links'}>{navItems.map(([label,v])=><button key={v} className={view===v||(v==='catalog'&&view==='detail')?'nav-active':''} onClick={()=>go(v)}>{label}</button>)}</nav>
   <div className="header-actions">
    <button className="icon-button" onClick={()=>go('catalog')} aria-label="Cari buku"><Search size={18}/></button>
    {contactCta('Hubungi kami','Hubungi kami',`Halo ${BRAND}, saya ingin bertanya.`,'button button-dark button-small header-cta')}
    <button className="icon-button mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Buka menu" aria-expanded={mobileMenu}>{mobileMenu?<X size={20}/>:<Menu size={20}/>}</button>
   </div>
  </div></header>

  <main>
  {view==='home'&&<>
   <section className="hero"><div className="section-wrap hero-inner">
    <div className="hero-copy">
     <div className="pill-glass"><Sparkles size={14}/> Penerbitan · Layanan Psikologi · Event</div>
     <h1>Menyalakan karya,<br/><em>menumbuhkan makna.</em></h1>
     <p className="hero-desc">{LEGAL} hadir seperti cahaya pertama di pagi hari: menerbitkan buku yang bermakna, mendampingi lewat layanan psikologi, dan merayakan kebersamaan melalui berbagai event.</p>
     <div className="hero-buttons"><button className="button button-sun" onClick={()=>go('services')}>Lihat layanan <ArrowRight size={16}/></button><button className="button button-ghost" onClick={()=>go(spotlight?'events':'catalog')}>{spotlight?'Event terbaru':'Jelajahi buku'}</button></div>
     {(published.length>0||publishedServices.length>0||upcomingEvents.length>0)&&<div className="hero-stats">
      {published.length>0&&<div><strong>{published.length}</strong><span>Judul buku</span></div>}
      {publishedServices.length>0&&<div><strong>{publishedServices.length}</strong><span>Layanan</span></div>}
      {upcomingEvents.length>0&&<div><strong>{upcomingEvents.length}</strong><span>Event aktif</span></div>}
     </div>}
    </div>
    <div className="hero-visual">
     <div className="sun"/><div className="horizon"/>
     {featured[0]&&<button className="float-book" onClick={()=>openBook(featured[0])} aria-label={`Lihat ${featured[0].title}`}><Cover book={featured[0]}/></button>}
     {spotlight&&<button className="float-card float-event" onClick={()=>go('events')}>
      <span className={`state-pill state-${eventState(spotlight,today).tone}`}>{eventState(spotlight,today).label}</span>
      <strong>{spotlight.title}</strong>
      <span className="float-meta"><CalendarDays size={14}/>{formatEventDate(spotlight)}</span>
      {spotlight.location&&<span className="float-meta"><MapPin size={14}/>{spotlight.location}</span>}
     </button>}
     {publishedServices[0]&&<button className="float-card float-service" onClick={()=>go('services')}>
      <span className="service-icon"><HeartHandshake size={20}/></span><span><small>Layanan unggulan</small><strong>{publishedServices[0].name}</strong></span>
     </button>}
    </div>
   </div></section>

   <div className="ticker" aria-hidden><div className="ticker-track">{[0,1].map(i=><span key={i}>PENERBITAN BUKU <i>✳</i> LAYANAN PSIKOLOGI <i>✳</i> EVENT &amp; KEGIATAN <i>✳</i> KARYA YANG MENERANGI <i>✳</i> PENERBITAN BUKU <i>✳</i> LAYANAN PSIKOLOGI <i>✳</i> EVENT &amp; KEGIATAN <i>✳</i> KARYA YANG MENERANGI <i>✳</i> </span>)}</div></div>

   <section className="section section-wrap">
    <div className="section-head center"><div><div className="eyebrow">Apa yang kami kerjakan</div><h2>Satu rumah,<br/><em>tiga cara berkarya.</em></h2></div></div>
    <div className="pillar-grid">{pillars.map(([title,desc,v,Icon])=><button key={v} className="pillar" onClick={()=>go(v)}><span className="pillar-icon"><Icon size={24}/></span><h3>{title}</h3><p>{desc}</p><span className="pillar-link">Selengkapnya <ArrowUpRight size={16}/></span></button>)}</div>
   </section>

   {spotlight&&<section className="spotlight"><div className="section-wrap">
    <div className="section-head"><div><div className="eyebrow">Event pilihan</div><h2>Jangan lewatkan<br/><em>yang satu ini.</em></h2></div><button className="text-link link-light" onClick={()=>go('events')}>Semua event <ArrowUpRight size={16}/></button></div>
    <article className="spotlight-card">
     <div className="spotlight-date"><span className={`state-pill state-${eventState(spotlight,today).tone}`}>{eventState(spotlight,today).label}</span><strong>{dateBlock(spotlight).days}</strong><em>{dateBlock(spotlight).sub}</em></div>
     <div className="spotlight-body">
      <h3>{spotlight.title}</h3>
      <div className="meta-row">{spotlight.location&&<span><MapPin size={15}/>{spotlight.location}</span>}{spotlight.time&&<span><Clock size={15}/>{spotlight.time}</span>}{spotlight.price&&<span>{spotlight.price}</span>}</div>
      {lines(spotlight.description).map(d=><p key={d}>{d}</p>)}
      <div className="spotlight-actions">{eventCta(spotlight)}</div>
     </div>
    </article>
    {upcomingEvents.length>1&&<div className="mini-events">{upcomingEvents.slice(1,4).map(ev=><button key={ev.id} className="mini-event" onClick={()=>go('events')}><span>{formatEventDate(ev)}</span><strong>{ev.title}</strong>{ev.location&&<small><MapPin size={13}/>{ev.location}</small>}</button>)}</div>}
   </div></section>}

   {publishedServices.length>0&&<section className="section section-wrap">
    <div className="section-head"><div><div className="eyebrow">Layanan kami</div><h2>Didampingi oleh<br/><em>yang ahli di bidangnya.</em></h2></div><button className="text-link" onClick={()=>go('services')}>Semua layanan <ArrowUpRight size={16}/></button></div>
    <div className="service-grid">{publishedServices.slice(0,3).map(s=><ServiceCard key={s.id} service={s} cta={serviceCta(s)}/>)}</div>
   </section>}

   {featured.length>0&&<section className="section-tint"><div className="section section-wrap">
    <div className="section-head"><div><div className="eyebrow">Dari rak kami</div><h2>Bacaan untuk<br/><em>menemani hari.</em></h2></div><button className="text-link" onClick={()=>go('catalog')}>Lihat semua buku <ArrowUpRight size={16}/></button></div>
    <div className="book-grid book-rail">{featured.map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>
   </div></section>}

   <section className="section section-wrap"><div className="cta-band">
    <div><div className="eyebrow eyebrow-dark">Mari terhubung</div><h2>Punya naskah, butuh pendampingan, atau ingin <em>berkolaborasi?</em></h2><p>Ceritakan kebutuhanmu. Tim kami siap membantu menemukan langkah yang tepat.</p></div>
    <div className="cta-actions">{contactCta('Chat via WhatsApp','Hubungi kami',`Halo ${BRAND}, saya ingin bertanya.`,'button button-dark')}<button className="button button-light" onClick={()=>go('authors')}><Feather size={16}/> Untuk penulis</button></div>
   </div></section>
  </>}

  {view==='catalog'&&<><PageHero eyebrow="Katalog buku" title={<>Temukan cerita<br/><em>berikutnya.</em></>} desc="Jelajahi judul-judul yang kami terbitkan untuk menemani perjalanan pikiranmu."/>
   <section className="section-wrap section-sm">
    <div className="catalog-controls"><label className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari judul, penulis, atau ISBN..."/>{query&&<button onClick={()=>setQuery('')} aria-label="Hapus pencarian"><X size={15}/></button>}</label><label className="select-wrap"><select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select><ChevronDown size={16}/></label></div>
    <div className="catalog-count">{filtered.length} buku ditemukan</div>
    <div className="book-grid">{filtered.map(b=><BookCard key={b.id} book={b} onOpen={openBook}/>)}</div>
    {filtered.length===0&&<div className="empty-state"><BookOpen size={30}/><h3>Belum ada buku yang cocok.</h3><p>Coba kata kunci atau kategori lainnya.</p><button className="button button-outline" onClick={()=>{setQuery('');setCategory('Semua Kategori')}}>Reset pencarian</button></div>}
   </section></>}

  {view==='detail'&&selected&&<section className="section-wrap section-sm detail-page">
   <button className="back-link" onClick={()=>go('catalog')}><ArrowLeft size={16}/> Kembali ke katalog</button>
   <div className="detail-layout"><div className="detail-cover"><Cover book={selected} large/></div>
    <div className="detail-copy"><span className="tag">{selected.category} · {selected.year}</span><h1>{selected.title}</h1><div className="detail-author">oleh <strong>{selected.author}</strong></div><p className="detail-description">{selected.description}</p><div className="detail-price">{money(selected.price)||'Informasi harga tersedia melalui kontak kami'}</div>
     <h3>Tentang buku ini</h3><p className="detail-synopsis">{selected.synopsis}</p>
     <div className="spec-grid">{selected.isbn&&<div><span>ISBN</span><strong>{selected.isbn}</strong></div>}{selected.pages&&<div><span>Jumlah halaman</span><strong>{selected.pages} halaman</strong></div>}<div><span>Bahasa</span><strong>Indonesia</strong></div><div><span>Penerbit</span><strong>{BRAND}</strong></div></div>
     {contactCta('Pesan via WhatsApp','Tanyakan buku ini',`Halo ${BRAND}, saya tertarik dengan buku "${selected.title}".`)}
    </div></div>
  </section>}

  {view==='about'&&<><PageHero eyebrow={`Tentang ${BRAND}`} title={<>Cahaya pertama<br/><em>untuk setiap karya.</em></>} desc={`"Arunika" berarti cahaya matahari pagi. Seperti namanya, ${LEGAL} ingin menjadi awal yang hangat bagi setiap gagasan, cerita, dan proses bertumbuh.`}/>
   <section className="section-wrap section-sm">
    <div className="story-columns"><div><div className="eyebrow">Apa yang kami percaya</div><h2>Setiap orang layak<br/>punya <em>ruang bertumbuh.</em></h2></div><div><p>Kami memandang karya sebagai jembatan: antara penulis dan pembaca, antara pengalaman dan pemahaman, antara pertanyaan hari ini dan kemungkinan esok hari.</p><p>Karena itu kami bekerja di tiga bidang yang saling menguatkan: penerbitan buku, layanan psikologi, dan event yang mempertemukan banyak orang.</p></div></div>
    <div className="pillar-grid pillar-compact">{pillars.map(([title,desc,v,Icon])=><button key={v} className="pillar" onClick={()=>go(v)}><span className="pillar-icon"><Icon size={22}/></span><h3>{title}</h3><p>{desc}</p></button>)}</div>
    <div className="values-grid">{[['01','Rasa ingin tahu','Selalu terbuka pada perspektif dan pengetahuan baru.'],['02','Ketulusan berkarya','Memberi perhatian pada ide, proses, dan orang yang kami layani.'],['03','Ruang bersama','Menghubungkan penulis, pembaca, klien, dan komunitas.']].map(([n,t,d])=><div key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
   </section></>}

  {view==='authors'&&<><PageHero eyebrow="Untuk penulis" title={<>Naskahmu punya<br/><em>tempat untuk tumbuh.</em></>} desc="Kami terbuka untuk mengenal ide dan naskah yang ingin kamu bagikan. Setiap proses dimulai dari percakapan yang jujur."/>
   <section className="section-wrap section-sm">
    <div className="values-grid">{[['01','Kenalkan idemu','Ceritakan gagasan, tema, dan siapa pembaca yang ingin kamu jangkau.'],['02','Kirim pengantar naskah','Siapkan sinopsis, profil penulis, dan contoh naskah untuk ditinjau.'],['03','Mari berdiskusi','Tim kami akan meninjau dan menghubungi kamu jika sesuai dengan arah penerbitan.']].map(([n,t,d])=><div key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
    <div className="notice-box"><Sparkles size={20}/><p><strong>Catatan:</strong> Mengirim naskah tidak menjamin penerbitan. Detail pengiriman resmi dapat ditambahkan setelah prosedur penerbitan ditetapkan.</p></div>
    {contactCta('Kirim lewat WhatsApp','Mulai percakapan',`Halo ${BRAND}, saya ingin mengajukan naskah.`)}
   </section></>}

  {view==='services'&&<><PageHero eyebrow="Layanan jasa" title={<>Didampingi oleh<br/><em>yang ahli di bidangnya.</em></>} desc="Layanan profesional untuk individu, sekolah, dan perusahaan, dikerjakan dengan perhatian dan kerahasiaan yang terjaga."/>
   <section className="section-wrap section-sm">
    {publishedServices.length?<div className="service-grid">{publishedServices.map(s=><ServiceCard key={s.id} service={s} cta={serviceCta(s)}/>)}</div>:<Empty icon={Briefcase} title="Belum ada layanan." desc="Layanan jasa akan segera tersedia."/>}
   </section></>}

  {view==='events'&&<><PageHero eyebrow="Event & kegiatan" title={<>Bertemu dan<br/><em>bertumbuh bersama.</em></>} desc="Festival, lomba, workshop, dan kegiatan lain yang kami selenggarakan bersama mitra dan komunitas."/>
   <section className="section-wrap section-sm">
    {upcomingEvents.length?<div className="event-list">{upcomingEvents.map(ev=><EventCard key={ev.id} ev={ev} today={today} cta={eventCta(ev)}/>)}</div>:<Empty icon={CalendarDays} title="Belum ada event mendatang." desc="Nantikan kegiatan kami berikutnya."/>}
    {pastEvents.length>0&&<><h2 className="subhead">Event sebelumnya</h2><div className="event-list">{pastEvents.map(ev=><EventCard key={ev.id} ev={ev} today={today} cta={null}/>)}</div></>}
   </section></>}

  {view==='contact'&&<><PageHero eyebrow="Hubungi kami" title={<>Yuk, mulai<br/><em>sebuah percakapan.</em></>} desc="Untuk pertanyaan tentang buku, layanan, event, atau kerja sama, pilih cara yang paling nyaman untukmu."/>
   <section className="section-wrap section-sm contact-grid">
    <div className="contact-card contact-wa"><span className="contact-icon"><MessageCircle size={22}/></span><h3>WhatsApp</h3><p>{settings.whatsapp?'Cara tercepat untuk menghubungi tim kami.':'Nomor WhatsApp akan segera tersedia.'}</p>{wa()&&<a className="button button-dark" href={wa(`Halo ${BRAND}, saya ingin bertanya.`)} target="_blank" rel="noreferrer">Chat sekarang <ArrowUpRight size={16}/></a>}</div>
    <div className="contact-card"><span className="contact-icon"><Mail size={22}/></span><h3>Email</h3><p>{settings.email||'Alamat email akan segera tersedia.'}</p>{settings.email&&<a className="text-link" href={`mailto:${settings.email}`}>Kirim email <ArrowUpRight size={15}/></a>}</div>
    <div className="contact-card"><span className="contact-icon"><Camera size={22}/></span><h3>Instagram</h3><p>{settings.instagram?'Ikuti kabar dan kegiatan terbaru kami.':'Segera hadir.'}</p>{settings.instagram&&<a className="text-link" href={settings.instagram} target="_blank" rel="noreferrer">Kunjungi Instagram <ArrowUpRight size={15}/></a>}</div>
   </section></>}

  {isAdminView&&<section className="admin-page">
   <aside className="admin-sidebar">
    <div className="admin-nav-label">Workspace</div>
    {adminNav.map(([label,v,Icon])=><button key={v} className={`admin-nav-item${view===v?' active':''}`} onClick={()=>go(v)}><Icon size={17}/> {label}</button>)}
    <button className="admin-nav-item" onClick={()=>go('settings')}><Settings size={17}/> Pengaturan</button>
    <div className="admin-sidebar-bottom"><button className="admin-nav-item" onClick={()=>go('home')}><ArrowUpRight size={17}/> Lihat website</button><button className="admin-nav-item" onClick={logout}><LogOut size={17}/> Keluar</button></div>
   </aside>
   <div className="admin-main">
    {view==='admin'&&<>
     <div className="admin-head"><div><div className="eyebrow">Admin Studio</div><h1>Kelola <em>katalog buku.</em></h1><p>Atur judul yang tampil di rak digital {BRAND}.</p></div><button className="button button-dark" onClick={startNew}><Plus size={16}/> Tambah buku</button></div>
     <div className="stats-grid"><div><span>Total buku</span><strong>{books.length}</strong></div><div><span>Published</span><strong>{published.length}</strong></div><div><span>Draft</span><strong>{books.filter(b=>b.status==='Draft').length}</strong></div><div><span>Buku pilihan</span><strong>{books.filter(b=>b.featured).length}</strong></div></div>
     {noticeBar}
     <div className="table-wrap"><div className="table-heading"><h2>Semua buku</h2><span>{books.length} judul</span></div><div className="table-scroll"><table><thead><tr><th>Buku</th><th>Kategori</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{books.map(b=><tr key={b.id}><td><div className="table-book"><div className="table-cover"><Cover book={b}/></div><div><strong>{b.title}</strong><small>{b.author}</small></div></div></td><td>{b.category}</td><td>{money(b.price)||'—'}</td><td>{statusPill(b.status)}{b.featured&&<span className="featured-label">Pilihan</span>}</td><td>{rowActions(()=>startEdit(b),()=>toggleStatus('books',b.id,b.status,fetchBooks),()=>deleteBook(b),b.status)}</td></tr>)}</tbody></table></div></div>
    </>}
    {view==='admin-services'&&<>
     <div className="admin-head"><div><div className="eyebrow">Admin Studio</div><h1>Kelola <em>layanan jasa.</em></h1><p>Atur layanan yang tampil di beranda dan halaman Layanan.</p></div><button className="button button-dark" onClick={startNewService}><Plus size={16}/> Tambah layanan</button></div>
     {noticeBar}
     <div className="table-wrap"><div className="table-heading"><h2>Semua layanan</h2><span>{services.length} layanan</span></div><div className="table-scroll"><table><thead><tr><th>Layanan</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{services.map(s=><tr key={s.id}><td><div className="table-text"><strong>{s.name}</strong><small>{s.description}</small></div></td><td>{s.price||'—'}</td><td>{statusPill(s.status)}</td><td>{rowActions(()=>startEditService(s),()=>toggleStatus('services',s.id,s.status,fetchServices),()=>deleteService(s),s.status)}</td></tr>)}</tbody></table></div></div>
    </>}
    {view==='admin-events'&&<>
     <div className="admin-head"><div><div className="eyebrow">Admin Studio</div><h1>Kelola <em>event.</em></h1><p>Atur event yang tampil di beranda dan halaman Event.</p></div><button className="button button-dark" onClick={startNewEvent}><Plus size={16}/> Tambah event</button></div>
     {noticeBar}
     <div className="table-wrap"><div className="table-heading"><h2>Semua event</h2><span>{events.length} event</span></div><div className="table-scroll"><table><thead><tr><th>Event</th><th>Tanggal</th><th>Lokasi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{events.map(ev=><tr key={ev.id}><td><div className="table-text"><strong>{ev.title}</strong><small>{ev.price||'—'}</small></div></td><td>{formatEventDate(ev)}{ev.time&&<small className="block">{ev.time}</small>}</td><td>{ev.location||'—'}</td><td>{statusPill(ev.status)}</td><td>{rowActions(()=>startEditEvent(ev),()=>toggleStatus('events',ev.id,ev.status,fetchEvents),()=>deleteEvent(ev),ev.status)}</td></tr>)}</tbody></table></div></div>
    </>}
   </div>
  </section>}

  {view==='edit'&&<section className="section-wrap section-sm edit-page">
   <button className="back-link" onClick={()=>go('admin')}><ArrowLeft size={16}/> Kembali ke admin</button>
   <div className="edit-heading"><div className="eyebrow">Admin Studio / Katalog</div><h1>{editing?'Edit buku':'Tambah buku baru'}</h1><p>Lengkapi informasi buku di bawah ini. Judul dan penulis wajib diisi.</p></div>
   <div className="edit-layout"><div className="edit-form">
    <div className="form-section"><h2>Informasi utama</h2>
     <div className="field"><label>Judul buku *</label><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Contoh: Ruang untuk Bertumbuh"/></div>
     <div className="field"><label>Penulis *</label><input value={form.author} onChange={e=>setForm({...form,author:e.target.value})} placeholder="Nama penulis"/></div>
     <div className="field"><label>Deskripsi singkat</label><textarea rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Ringkasan singkat yang tampil di kartu buku"/></div>
     <div className="field"><label>Sinopsis lengkap</label><textarea rows={5} value={form.synopsis} onChange={e=>setForm({...form,synopsis:e.target.value})} placeholder="Ceritakan isi buku..."/></div>
     <div className="form-row"><div className="field"><label>Kategori</label><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></div><div className="field"><label>Tahun terbit</label><input value={form.year} onChange={e=>setForm({...form,year:e.target.value})} placeholder="2026"/></div></div>
    </div>
    <div className="form-section"><h2>Detail buku</h2>
     <div className="form-row"><div className="field"><label>ISBN</label><input value={form.isbn} onChange={e=>setForm({...form,isbn:e.target.value})} placeholder="978-..."/></div><div className="field"><label>Jumlah halaman</label><input value={form.pages} onChange={e=>setForm({...form,pages:e.target.value})} placeholder="184"/></div></div>
     <div className="field"><label>Harga (Rupiah)</label><input type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="89000"/></div>
    </div>
    <div className="form-section"><h2>Publikasi</h2>
     <label className="check-field"><input type="checkbox" checked={form.featured} onChange={e=>setForm({...form,featured:e.target.checked})}/> Tampilkan sebagai buku pilihan di beranda</label>
     <div className="field"><label>Status</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value as Book['status']})}><option value="Draft">Draft — belum tampil di publik</option><option value="Published">Published — tampil di katalog</option></select></div>
    </div>
    <div className="edit-actions"><button className="button button-outline" onClick={()=>go('admin')}>Batal</button><button className="button button-dark" onClick={saveBook}>Simpan buku <Check size={16}/></button></div>
    {notice&&<p className="form-error">{notice}</p>}
   </div>
   <div className="cover-editor"><h3>Cover buku</h3><p>Upload gambar cover atau gunakan desain placeholder sementara.</p><div className="cover-preview"><Cover book={form} large/></div><label className="button button-outline upload-button"><Upload size={16}/> Upload cover<input type="file" accept="image/*" onChange={e=>uploadCover(e.target.files?.[0])} hidden/></label>{form.cover&&<button className="remove-cover" onClick={()=>setForm({...form,cover:''})}>Hapus cover</button>}</div>
   </div>
  </section>}

  {view==='service-edit'&&<section className="section-wrap section-sm edit-page">
   <button className="back-link" onClick={()=>go('admin-services')}><ArrowLeft size={16}/> Kembali ke admin</button>
   <div className="edit-heading"><div className="eyebrow">Admin Studio / Layanan</div><h1>{editingService?'Edit layanan':'Tambah layanan baru'}</h1><p>Lengkapi informasi layanan di bawah ini. Nama layanan wajib diisi.</p></div>
   <div className="edit-form narrow">
    <div className="form-section"><h2>Informasi layanan</h2>
     <div className="field"><label>Nama layanan *</label><input value={serviceForm.name} onChange={e=>setServiceForm({...serviceForm,name:e.target.value})} placeholder="Contoh: Biro Jasa Psikologi"/></div>
     <div className="field"><label>Deskripsi singkat</label><textarea rows={3} value={serviceForm.description} onChange={e=>setServiceForm({...serviceForm,description:e.target.value})} placeholder="Ringkasan layanan"/></div>
     <div className="field"><label>Rincian layanan (satu per baris)</label><textarea rows={5} value={serviceForm.details} onChange={e=>setServiceForm({...serviceForm,details:e.target.value})} placeholder={'Psikotes rekrutmen\nKonseling individu'}/></div>
     <div className="field"><label>Harga</label><input value={serviceForm.price} onChange={e=>setServiceForm({...serviceForm,price:e.target.value})} placeholder="Mulai Rp150.000 / sesi"/></div>
    </div>
    <div className="form-section"><h2>Publikasi</h2><div className="field"><label>Status</label><select value={serviceForm.status} onChange={e=>setServiceForm({...serviceForm,status:e.target.value as Service['status']})}><option value="Draft">Draft — belum tampil di publik</option><option value="Published">Published — tampil di website</option></select></div></div>
    <div className="edit-actions"><button className="button button-outline" onClick={()=>go('admin-services')}>Batal</button><button className="button button-dark" onClick={saveService}>Simpan layanan <Check size={16}/></button></div>
    {notice&&<p className="form-error">{notice}</p>}
   </div>
  </section>}

  {view==='event-edit'&&<section className="section-wrap section-sm edit-page">
   <button className="back-link" onClick={()=>go('admin-events')}><ArrowLeft size={16}/> Kembali ke admin</button>
   <div className="edit-heading"><div className="eyebrow">Admin Studio / Event</div><h1>{editingEvent?'Edit event':'Tambah event baru'}</h1><p>Lengkapi informasi event di bawah ini. Judul dan tanggal mulai wajib diisi.</p></div>
   <div className="edit-form narrow">
    <div className="form-section"><h2>Informasi event</h2>
     <div className="field"><label>Judul event *</label><input value={eventForm.title} onChange={e=>setEventForm({...eventForm,title:e.target.value})} placeholder="Contoh: Festival Hari Ibu 2026"/></div>
     <div className="field"><label>Deskripsi (satu paragraf per baris)</label><textarea rows={4} value={eventForm.description} onChange={e=>setEventForm({...eventForm,description:e.target.value})} placeholder="Ceritakan tentang event ini..."/></div>
     <div className="form-row"><div className="field"><label>Tanggal mulai *</label><input type="date" value={eventForm.date} onChange={e=>setEventForm({...eventForm,date:e.target.value})}/></div><div className="field"><label>Tanggal selesai</label><input type="date" value={eventForm.end_date||''} min={eventForm.date} onChange={e=>setEventForm({...eventForm,end_date:e.target.value})}/></div></div>
     <div className="form-row"><div className="field"><label>Waktu</label><input value={eventForm.time} onChange={e=>setEventForm({...eventForm,time:e.target.value})} placeholder="19.00–21.00 WIB"/></div><div className="field"><label>Lokasi</label><input value={eventForm.location} onChange={e=>setEventForm({...eventForm,location:e.target.value})} placeholder="Nama tempat atau Online"/></div></div>
     <div className="form-row"><div className="field"><label>Biaya</label><input value={eventForm.price} onChange={e=>setEventForm({...eventForm,price:e.target.value})} placeholder="Contoh: Gratis atau Rp50.000"/></div><div className="field"><label>Link pendaftaran</label><input value={eventForm.link} onChange={e=>setEventForm({...eventForm,link:e.target.value})} placeholder="https://..."/></div></div>
    </div>
    <div className="form-section"><h2>Publikasi</h2><div className="field"><label>Status</label><select value={eventForm.status} onChange={e=>setEventForm({...eventForm,status:e.target.value as EventItem['status']})}><option value="Draft">Draft — belum tampil di publik</option><option value="Published">Published — tampil di website</option></select></div></div>
    <div className="edit-actions"><button className="button button-outline" onClick={()=>go('admin-events')}>Batal</button><button className="button button-dark" onClick={saveEvent}>Simpan event <Check size={16}/></button></div>
    {notice&&<p className="form-error">{notice}</p>}
   </div>
  </section>}

  {view==='settings'&&<section className="section-wrap section-sm edit-page">
   <button className="back-link" onClick={()=>go('admin')}><ArrowLeft size={16}/> Kembali ke admin</button>
   <div className="edit-heading"><div className="eyebrow">Admin Studio</div><h1>Pengaturan <em>brand.</em></h1><p>Kelola informasi perusahaan. Login admin memakai Supabase Auth.</p></div>
   <div className="edit-form narrow"><div className="form-section"><h2>Informasi perusahaan</h2>
    <div className="field"><label>Nama brand</label><input value={settings.brand||''} onChange={e=>setSettings({...settings,brand:e.target.value})}/></div>
    <div className="field"><label>Nama legal</label><input value={settings.legal||''} onChange={e=>setSettings({...settings,legal:e.target.value})}/></div>
    <div className="field"><label>Tagline</label><input value={settings.tagline||''} onChange={e=>setSettings({...settings,tagline:e.target.value})}/></div>
    <div className="field"><label>Email kontak</label><input value={settings.email||''} onChange={e=>setSettings({...settings,email:e.target.value})} placeholder="email@perusahaan.com"/></div>
    <div className="field"><label>Instagram URL</label><input value={settings.instagram||''} onChange={e=>setSettings({...settings,instagram:e.target.value})} placeholder="https://instagram.com/..."/></div>
    <div className="field"><label>Nomor WhatsApp</label><input value={settings.whatsapp||''} onChange={e=>setSettings({...settings,whatsapp:e.target.value})} placeholder="628..."/></div>
   </div>
   <div className="edit-actions"><button className="button button-dark" onClick={async()=>{const{error}=await supabase.from('company_settings').update({brand:settings.brand,legal:settings.legal,tagline:settings.tagline,email:settings.email,instagram:settings.instagram,whatsapp:settings.whatsapp}).eq('id',true);if(error){setNotice('Gagal simpan: '+error.message);return;}setNotice('Pengaturan tersimpan.');go('admin');}}>Simpan pengaturan <Check size={16}/></button></div></div>
  </section>}
  </main>

  {!isStudio&&<footer className="site-footer"><div className="section-wrap footer-grid">
   <div className="footer-brand"><Logo light onClick={()=>go('home')}/><p>{settings.tagline||TAGLINE}<br/>Penerbitan buku, layanan psikologi, dan event dari {LEGAL}.</p></div>
   <div className="footer-col"><h4>Jelajahi</h4>{navItems.map(([label,v])=><button key={v} onClick={()=>go(v)}>{label}</button>)}<button onClick={()=>go('authors')}>Untuk Penulis</button></div>
   <div className="footer-col"><h4>Hubungi</h4>{wa()&&<a href={wa()} target="_blank" rel="noreferrer">WhatsApp</a>}{settings.email&&<a href={`mailto:${settings.email}`}>{settings.email}</a>}{settings.instagram&&<a href={settings.instagram} target="_blank" rel="noreferrer">Instagram</a>}<button onClick={()=>go('contact')}>Halaman kontak</button></div>
  </div><div className="section-wrap footer-bottom"><span>© {new Date().getFullYear()} {LEGAL}</span><button onClick={()=>{setLoginError('');go('admin')}}>Admin</button></div></footer>}

  {isAdminView&&!admin&&<div className="modal-backdrop"><div className="login-modal">
   <button className="modal-close" onClick={()=>go('home')} aria-label="Tutup"><X size={18}/></button>
   <span className="brand-icon"><ShieldCheck size={21}/></span>
   <div className="eyebrow">Admin Studio</div>
   <h2>Selamat datang <em>kembali.</em></h2>
   <p>Masuk untuk mengelola buku, layanan, dan event.</p>
   <div className="field"><label>Email admin</label><input value={loginUser} onChange={e=>setLoginUser(e.target.value)} onKeyDown={e=>e.key==='Enter'&&login()} placeholder="admin@email.com" autoComplete="username"/></div>
   <div className="field"><label>Password</label><input type="password" value={loginPass} onChange={e=>setLoginPass(e.target.value)} onKeyDown={e=>e.key==='Enter'&&login()} placeholder="••••••••" autoComplete="current-password"/></div>
   {loginError&&<p className="form-error">{loginError}</p>}
   <button className="button button-dark login-submit" onClick={login}>Masuk ke dashboard <ArrowRight size={16}/></button>
  </div></div>}
 </div>;
}
export default App;
