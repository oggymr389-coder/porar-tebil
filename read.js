// "পড়ো" অংশ: শুধু রিভিশন নোট, কোনো পরীক্ষা নেই। নোট থাকে notes.json-এ {"টপিক কোড":{title,stars,count,formulas,patterns,traps,diagram}}
export function makeReader({F,db,SYL,sylReady,v,el,add,btn,go}){
  const groups=[["পদার্থবিজ্ঞান",1,"১ম"],["জীববিজ্ঞান",1,"১ম"],["জীববিজ্ঞান",2,"২য়"]];
  const bn=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
  let loading;
  const load=()=>loading||(loading=Promise.all([
    fetch("./notes.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error("notes.json পাওয়া যায়নি");return r.json()}),
    sylReady
  ]).catch(e=>{loading=null;throw e}));
  const stars=n=>"★".repeat(n)+"☆".repeat(3-n);
  const section=(title,list)=>list?.length?[el("h3",title),...list.map(s=>{
    const extra=s.startsWith("[অতিরিক্ত]");
    return el("div",(extra?"➕ "+s.slice(11).trim():"• "+s),extra?"muted":"");
  })]:[];

  function chapterPage(c,notes){return function page(){
    const topic=(t,i)=>{
      const n=notes[t.id],d=add(el("details",null,"card pickbox"),el("summary",bn(i+1)+". "+(n?.title||t.name)+(n?" "+stars(n.stars):"")));
      if(!n)return add(d,el("div","নোট এখনো যোগ হয়নি","muted"));
      const pic=el("pre",n.diagram);pic.style.cssText="overflow-x:auto;line-height:1.4;font-size:14px";
      return add(d,el("div",n.count?"বিগত প্রশ্ন "+bn(n.count)+"টি":"বিগত প্রশ্ন আসেনি","muted"),
        ...section("সূত্র ও তথ্য",n.formulas),...section("যেভাবে প্রশ্ন আসে",n.patterns),...section("ফাঁদ",n.traps),...(n.diagram?[pic]:[]));
    };
    v.replaceChildren(el("h2",c.name),el("div","★ বেশি মানে বেশি গুরুত্বপূর্ণ। ➕ চিহ্ন মানে অতিরিক্ত তথ্য।","muted"),...c.topics.map(topic));
  }}

  return async function readPage(){
    v.replaceChildren(el("p","লোড হচ্ছে…"));
    const here=v.firstChild;
    try{
      const [notes]=await load();
      if(!here.isConnected)return;
      v.replaceChildren(...groups.flatMap(([subject,paper,label])=>[el("h2","পড়ো: "+subject+" "+label+" পত্র"),
        ...SYL.filter(c=>c.subject.normalize()===subject.normalize()&&c.paper===paper).map(c=>{
          const done=c.topics.filter(t=>notes[t.id]).length;
          return add(btn(null,()=>go(chapterPage(c,notes)),"card"),el("b",c.no+". "+c.name),el("div",done?bn(done)+"টি টপিকের নোট":"নোট বাকি","muted"));
        })]));
    }catch(e){if(here.isConnected)v.replaceChildren(el("p","নোট লোড করা যায়নি: "+e.message))}
  };
}
