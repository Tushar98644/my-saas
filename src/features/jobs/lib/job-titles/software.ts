// Is a title software or IT work, another engineer's, or neither? Any "engineer", "architect" or "analyst" used to count as
// software. Read a part of the title at a time, in English words (translate.ts), from word lists alone.

type Mark =
  | "name" // The job by itself, unless another job follows: "systems analyst".
  | "field" // What the job is about, enough alone unless another job is named: "cybersecurity", not "cybersecurity recruiter".
  | "wired" // The same, unless a physical thing is named: "network technician", "battery application development".
  | "alone" // The job by itself when it opens its part: "tech lead", not "surgical tech lead".
  | "it" // Software or IT, whatever the job's own word: "IT manager", "SAP consultant".
  | "code" // Software only for engineers, developers, administrators and the like: "Java", "mobile".
  | "weak" // The same, unless a physical thing is named too: "infrastructure", "electrical infrastructure".
  | "hard" // Engineers of physical things.
  | "other" // Another job, whatever it is about: a seller, teacher or buyer of software.
  | "engineer"
  | "developer"
  | "keeper" // Needs an "it" or "code" word: "Linux administrator".
  | "any"; // Needs an "it" word.

const WORDS: Readonly<Record<Mark, string>> = {
  name:
    "sdet,swe,member of technical staff,member of the technical staff,scrum master,release train engineer,programmer analyst,penetration tester,pentester,ethical hacker,red team operator,soc analyst,threat hunter,sysadmin,sysops,webmaster," +
    "cto,cio,ciso,chief technology officer,chief information officer,chief information security officer,computer programmer,computer technician,computer support,pc technician,systems analyst,system analyst,systems administrator," +
    "system administrator,systems administration,system administration,systems admin,system admin,noc technician,noc analyst,database administrator,database administration,dba,database analyst,server administrator,web administrator," +
    "m365 administrator,solution architect,solutions architect,enterprise architect,technical architect,system architect,systems architect,integration architect,application architect,applications architect,it architect," +
    "developer advocate,developer relations,developer evangelist,agile coach,software engineer,software developer,web developer,software tester,qa tester,automation tester,application developer,app developer," +
    "information technology specialist,information technology technician,security analyst,security control assessor,security researcher,digital network exploitation analyst,functional analyst,application analyst,platform administrator,data warehouse administrator,applications analyst," +
    "vulnerability researcher,detection engineer,detection engineering,system integrator,systems integrator,technology consultant,informatics specialist,informaticist,test analyst,mobile engineer,mobile engineering,mobile developer,qa engineer,qa automation engineer,java dev,software dev,web dev,manual tester,uat tester,performance tester,applications tester,application tester,security tester,soc engineer,workplace engineer,business systems analyst,business system analyst,red team engineer,qa manual,threat research,threat researcher,is engineer,information systems engineer,functional architect,deployed architect,financial systems engineer,business applications engineer,business applications engineering,business technology engineer,migration architect,migrations architect,digital architect,solution architekt,customer reliability engineer,automation developer,solution developer,solutions developer,3rd line engineer,2nd line engineer,1st line engineer,third line engineer,second line engineer,first line engineer,partner engineer,partner engineering,application operations engineer,sd wan engineer,qa architect,collaboration engineer,technology architect,technology architects,networking engineer,network consultant,growth engineer,enterprise architect,ux engineer,ui engineer,bi engineer,sqa engineer,technical architect,technical architects,application administrator,applications administrator,prompt engineer,go engineer,go developer",
  field:
    "devops,dev ops,devsecops,mlops,sre,site reliability,help desk,helpdesk,service desk,servicedesk,desktop support,desk side support,deskside support,it support,it helpdesk,it service desk,1st line support,2nd line support,3rd line support," +
    "service architect,delivery architect,presales architect,legal systems engineer,e business architect,first line support,second line support,third line support,l1 support,l2 support,l3 support,application support,applications support,end user support,end user computing,full stack,fullstack,penetration testing,cybersecurity," +
    "cyber security,information security,infosec,cyber defense,cyber defence,security operations center,security detection,detection and response,threat intelligence,vulnerability management,network operations center,software development,software engineering,web development," +
    "software testing,test automation,qa automation,identity management,network operations tier,cloud security,pentest,pentester,penetration testing,tech architecture,information assurance,unified communications,unified communication,identity and access management,identity access management,technology consulting,tech consulting,tech cons,software test,red team,red teaming,purple team,secops,devex,corpsec,detection response,microsegmentation,micro segmentation,identity security,application security,cloud security,solution architecture,solutions architecture,cyber soc,soc manager,soc lead,soc team lead,soc tier,soc incident,soc monitoring,soc automation,soc detection,analyste soc,soc analytiker,soc elemző,integrateur soc,intégrateur soc,csirt,technical architecture,enterprise architecture,developer tooling,ai tooling,genai tooling,agentic tooling,ml tooling,platform tooling,platform and tooling,internal tooling,dev tooling,database tooling,ea tooling,cloud tooling,security tooling,devops tooling,software tooling,developer experience,soc l1,soc l2,soc l3,l1 soc,l2 soc,l3 soc",
  wired:
    "application development,application manager,applications manager,network specialist,network specialists,network administrator,network admin,network administration,network technician,network analyst,network operations technician,data center technician,datacenter technician,data centre technician,data center operations technician",
  alone: "tech lead,lead tech,sde",
  it:
    "it,ict,information technology,information system,information systems,cyber,it security,software,sw,itsm,itil,esm,siam,sap,s 4hana,s4 hana,4hana,abap,servicenow,salesforce,sharepoint,dynamics 365,d365,netsuite,workday," +
    "cloud,aws,azure,kubernetes,linux,unix,vmware,citrix,active directory,m365,microsoft 365,office 365,siem,splunk,erp,network operations,network security,noc,mainframe,peoplesoft,mulesoft,guidewire,computer systems,it&d,power platform,power apps,power automate,uipath,rpa,incident response,vulnerability,ot security,ai security,appsec,product security,endpoint security,data security,business systems,embedded software,windows server,cyberark,okta,sailpoint,cloudops,ms365,microsoft365,zero trust,digital workplace,modern workplace",
  code:
    "web,website,gcp,mobile application,frontend,front end,backend,back end,mobile app,ios,android,java,javascript,typescript,python,php,ruby,ruby on rails,golang,rust,scala,kotlin,c++,c#,.net,dotnet,asp.net,react,react.js,reactjs," +
    "react native,angular,vue,vue.js,node,node.js,nodejs,django,laravel,wordpress,shopify,magento,drupal,unity,unreal,gameplay,rendering,api,blockchain,solidity,smart contract,web3,firmware,windows,cobol,oracle,sql,pl sql," +
    "etl,middleware,networking,networks,server,servers,virtualization,endpoint,observability,compiler,kernel,distributed systems,algorithm,algorithms,hpc,agentic,genai,gen ai,generative ai,llm,nlp," +
    "computer vision,machine learning,deep learning,ml,database,databases,big data,business intelligence,power bi,software test,security operations," +
    "identity,iam,saas,forward deployed,developer productivity,developer experience,martech,crm,appian,pega,sitecore,snowflake,databricks,elasticsearch,kafka," +
    "computer,desktop,wintel,terraform,openshift,jira,dataops,euc,palo alto,ci cd,reverse engineering,reverse,microservices,crypto,cryptography,user interface,ui,low code,digital twin software,ai safety,trust and safety,trust safety,large language model,large language models,virtualisation,release engineering,finops,anaplan,dynatrace,commvault,netapp,nutanix,outsystems,mendix,informatica,postgres,postgresql,mysql,mongodb,clickhouse,istio,service mesh,load balancing,firewall,selenium,playwright,cucumber,gtm systems",
  weak: "data,ai,artificial intelligence,network,security,platform,infrastructure,infra,embedded,game,games,graphics,storage,release,app,apps,ads,payment,payments,checkout,ecommerce,e commerce,commerce,monetization,marketplace,vdi,ux,inference,wealth management,agent,agents,agentic,integrations,rl,reinforcement learning,evals,post training,superintelligence,foundation models,knowledge graph,ontology,trading,compute,search,ledger,billing,fraud,grc,browser,runtime,arcgis,iaas,orchestration,cpq,reconciliation,personalization,experimentation,fintech,crypto,blockchain,wallet,trust and safety,privacy,internal tools,developer tools,veeva,digital core,digital channels,workspace,palantir,atlassian,mdm,gis,geospatial,esri,arcgis enterprise,soar,hyperautomation,voip,semantic,oss,bss,google,aiops,forescout,pam,defender,microsoft sentinel,agentforce,cmdb,sdwan,epic,call center,call centre,contact center,contact centre,workflow,hosting,sdk,icam,idam,nifi,secrets,patch,patching,anticheat,anti cheat,apigee,boomi,pimcore,dbt,sfmc,sfdc,aem,cms,onestream,adtech,rag,iga,edr,etrading,tosca,teamcenter,plm,windchill,metadata,dataset,math libraries,digital twin,devrel,msp,datapower,ad tech,adtech,logging,coding,hiportfolio,device management,modern device,modern workplace,disaster recovery,context,recommendation,recommendations,operating systems,messaging,authentication,authorization,packet,switching,protocol development,bsp,bios,wms,warehouse management systems,warehouse management system,workload,edi,entra,elastic,jvm,kong,openstack,speech,slack,spark,streaming,vault,zuora,workato,camunda,perl,openbmc,mpls,ebs,bpm,hcm,hris,ecm,pos,sccm,nms,lims,quantitative,securities,fx,copilot,dataplane,langfuse,cpaas,genesys,idp,autosar,qnx,rtos,hypervisor,render,graphics,multimodal,vr,xr,augmented reality,kintone,dwh,devx,deskside,collaboration services,document services,content services,appium,robot framework,selenium,playwright,argo cd,gitlab,agile,mes,pas x,investment management,insider risk,rule management,cssp,token,voice,telephony,ccaas,oci,adobe,workfront,backup,sd wan,sase,infoblox,f5,pki,certificate lifecycle,privileged access,access management,secure access,threat,anomaly detection,application integration,equity derivatives,structured products,hedge funds,treasury,digital finance,lending,core banking,banking,capital markets,financial products,mobile device management,intune,macos,cisco,murex,dlp,manhattan,blue yonder,enterprise technology,information protection",
  hard:
    "clean water,supply network,dealer network,lighting,generator,generators,cash application,cash applications,crystal growth,epi growth,epitaxial growth,film growth,design release,design and release,sap ok,sap friendly,sap accepted,class a cdl,cdl a,cdl class,uas,air conditioning,energy storage,cold storage,gas storage,laboratory infrastructure,lab infrastructure,smart infrastructure,asic frontend,asic front end,soc frontend,analog front end,rf front end,mechanical,electrical,elektronik,elektrotechnik,elektro,maschinenbau,mekanik,electronics,electronic,electro,electromechanical,electro mechanical,civil,structural,structures,structure,chemical,manufacturing,industrial,industrialization,production,plant,hvac,hvacr,mep,piping,pipe," +
    "hydraulic,hydraulics,hydrology,thermal,fluid,fluids,aero,aerodynamics,aerospace,aeronautical,avionics,propulsion,flight,aircraft,airframe,space,spacecraft,satellite,payload,vehicle,vehicles,automotive,powertrain,drivetrain,chassis," +
    "battery,batteries,cell,power,grid,substation,switchgear,high voltage,low voltage,power electronics,energy,energy storage,bess,solar,pv,wind,nuclear,reactor,oil,gas,drilling,petroleum,reservoir,mining,geotechnical,geological,environmental," +
    "water,wastewater,traffic,transportation,rail,railway,road,roadway,highway,bridge,bridges,tunnel,marine,naval,ship,materials,material,metallurgical,metallurgy,polymer,composites,packaging,optical,optics,photonics,laser,rf,radio,antenna," +
    "radar,sonar,microwave,analog,mixed signal,ams,asic,fpga,vlsi,rtl,dft,silicon,semiconductor,wafer,cmp,etch,lithography,dram,nand,hbm,circuit,circuits,pcb,cca,layout,hardware,hw,chip,soc design,tooling,mold,machine,machinery,machining," +
    "instrumentation,instrument,instruments,controls,control,control systems,plc,scada,mechatronics,mechatronic,biomedical,medical device,medical devices,bioprocess,pharmaceutical,ehs,hse,safety,fire,fire protection,acoustic,acoustics,vibration,nvh,stress,cae," +
    "fea,cfd,supplier,warranty,npi,lean,continuous improvement,six sigma,equipment,installation,locomotive,stationary,crash,gnc,guidance,weapons,missile,hypersonics,telecom,telecommunications,fiber,tower,elevator,elevators,crane," +
    "combustion,turbine,turbomachinery,engine,engines,corrosion,welding,paint,glass,textile,food,agricultural,surface,subsea,offshore,rotating,static,yield,module,cryogenic,vacuum,plasma,sensor,sensors,imaging,camera,building," +
    "buildings,facilities,facility,construction,estimating,cnc,tool,data center,data centre,datacenter,landscape,interior,cost,maintenance,process,utilities,utility,wireless,test equipment,qa qc,geothermal,biomass,flood,drainage," +
    "highways,railways,signalling,rolling stock,physical design,design verification,analogue,harness,wiring,ev,charging,interiors,seating,body,robotics hardware,avionic,ground,launch",
  other:
    "scientist,operations research system analyst,operations research systems analyst,operations research analyst,management system analyst,management systems analyst,sales,seller,account,accounts,business development,business developer,presales,pre sales,recruiter,recruiting,recruitment,talent,sourcer,marketing,marketer,copywriter,content,counsel,attorney,lawyer,legal,paralegal," +
    "compliance,teacher,teaching,lecturer,professor,instructor,faculty,tutor,trainer,training,curriculum,translator,editor,writer,buyer,procurement,purchasing,sourcing,category,auditor,audit,accountant,accounting,controller,payroll," +
    "bookkeeper,receptionist,secretary,driver,nurse,product manager,product owner,product management,product marketing,product designer,designer,ux,customer success,customer service,customer support,customer care," +
    "community,partner manager,partner managers,partnership,partnerships,underwriter,underwriting,broker,trader,investment,cashier,store,contracts,contract manager,licensing,communications,event,events,finance,financial,tax," +
    "hr,human resources,executive assistant,administrative assistant,kitchen,insurance,patent,economist,policy,research scientist,data scientist,account executive,alliance,alliances,revenue,growth,reinsurance,actuarial,actuary,claims,event security,industrial security,physical security,personnel security,security systems integrator,go to market,facilitator,learning architect,commercial lead,commercial manager,commercial director,safety and security,business process architect,business architect,enterprise business architect,planning process architect,success architect,channel manager,channel specialist,channel sales,bid manager,tender manager,proposal manager,capture manager,mergers,evaluator",
  engineer:
    "engineer,engineers,engr,engineer in training,engineering,architect,architects,architecture",
  developer: "developer,developers,programmer,programmers",
  keeper: "administrator,administrators,admin,technician,technicians,tech,tester,testers,dev,eng",
  any:
    "analyst,analysts,specialist,specialists,consultant,consultants,consulting,manager,managers,mgr,management,director,head,lead,leader,supervisor,coordinator,officer,expert,advisor,adviser,professional,associate,assistant," +
    "intern,interns,internship,trainee,apprentice,apprenticeship,student,graduate,operator,operations,support,service,services,vice president,vp,chief,administration,executive,project manager,program manager,business analyst,business functional analyst,delivery manager," +
    "service delivery,generalist,agent,technologist,governance,partner,strategist,planner",
};

const LEXICON = new Map<string, Mark>();
// The most words a phrase has, by its first word.
const LONGEST = new Map<string, number>();
for (const [mark, list] of Object.entries(WORDS) as [Mark, string][])
  for (const named of list.split(","))
    for (const phrase of mark === "other" ? [named, `${named}s`] : [named]) {
      if (!LEXICON.has(phrase)) LEXICON.set(phrase, mark);
      const words = phrase.split(" ");
      LONGEST.set(words[0]!, Math.max(LONGEST.get(words[0]!) ?? 0, words.length));
    }

const set = (list: string) => new Set(list.split(","));
// What a developer develops when it is no code, and the programmers of machines and of events.
const NOT_CODE = set(
  "business,estate,property,land,curriculum,training,recipe,fashion,apparel,product,project,content,course,talent,menu,franchise,community,leadership,organizational,organisational,market,network,sales,channel,partner,supplier," +
    "food,beauty,garment,knit,knitwear,footwear,accessories,people,client,instructional,wind,solar,energy,hotel,housing,retail,film,photo,site,green,fragrance,flavor,flavour,formulation,process,method,assay,concept,creative," +
    "material,materials,chef,wellness,exercise,economic,workforce,skills,practice,brand,learning,cnc,nc,cam,cad cam,machine,laser,cmm,radio,event,events,fitness,festival,music,program,programme,broadcast,swiss,mill,lathe,edm," +
    "production,arts,cultural,sport,sports,rural,regional,packaging,trade,dealer,portfolio,corporate,capability,career,kitchen,sample,pattern,textile,color,colour,hr,affars,geschafts,werkstoff,foncier,kurs,methoden,projekt,projekte,produkt,formulierungs,opleidings,opleiding,skol,kompetens,verksamhets",
);
const MACHINES = set("plc,scada,hmi,dcs,control,controls,robot,robotics,robotic");
// What a software engineer may work on, though alone each names another job: "Software Engineer, Payroll Event Streaming".
const TOPICS = set(
  "account,accounts,content,contents,finance,finances,financial,event,events,community,growth,marketing,talent,claims,insurance,revenue,revenues,payroll,tax,sourcing,procurement,purchasing,partnership,partnerships,communications," +
    "policy,training,curriculum,legal,compliance,audit,hr,human resources,customer success,customer service,customer support,customer care,licensing,contracts,store,stores,kitchen,sales,underwriting,investment,alliance,alliances,category,ux,scientist,scientists",
);
// An engineer of the books writes software: "Finance Systems Engineer".
const MONEY = set("finance,finances,financial,accounting,payroll,hr,human resources");
// Engineers of a site: "infrastructure" is then roads and pipes.
const ON_SITE = set(
  "project,projects,site,field,design,resident,planning,estimating,commissioning,proposal,tender,civils",
);
const STAFF = set(
  "manager,managers,management,specialist,specialists,representative,executive,coordinator,associate,consultant,director,trainer,partner,officer,advisor,adviser,assistant,clerk,analyst,lead,agent",
);
// Names of software nobody but its own people puts in a title.
const PRODUCTS = set(
  "sap,abap,s 4hana,s4 hana,4hana,servicenow,sharepoint,dynamics 365,d365,kubernetes,mulesoft,guidewire,mainframe,siem,cyberark,sailpoint,commvault,openshift,java,.net,dotnet",
);
const VAGUE = set(
  "web,website,crm,martech,saas,identity,crypto,ui,user interface,computer,desktop,networking,networks,server,servers,reverse,rendering,algorithm,algorithms,trust and safety,trust safety,cloud,mobile app,agentic,genai,gen ai,generative ai,llm,nlp,machine learning,deep learning,ml,business intelligence,power bi,big data",
);
const BOSS_OF = set("to,the,our");
const LEADS_IT =
  /(?:^| )(?:director|head|vp|president|chief) of (?:information )?technology(?: (?:services|operations|infrastructure|platforms?))*$/;
const FOUNDING =
  /\bfounding (?:(?:senior|staff|principal|lead|product) )*engineer|\bsolutions? engineering\b/;
const TOKEN = /\.net\b|[\p{L}\p{N}]+(?:\.js\b|&[\p{L}\p{N}]+)*[+#]*/gu;

export type Technical = {
  // Software and IT; an engineer of something else or of nothing the title says; or nothing to say.
  kind: "software" | "engineer";
  // The title says what is engineered, so the post's skills can't make it software.
  hard: boolean;
  // A start-up's first engineer writes software unless the title says otherwise.
  founding?: boolean;
  // Wins over whatever other kind the part names.
  sure: boolean;
  // Told by what the job is about, not by a software job's own name.
  about?: boolean;
  // Where the job's word ends in the part.
  end: number;
};

type Found = { mark: Mark; word: string; end: number; before: string; after: string };

// The last part read is kept: up to three questions are asked of each.
let lastRead: { part: string; marks: Found[] } = { part: "", marks: [] };

function marksOf(part: string): Found[] {
  if (part === lastRead.part) return lastRead.marks;
  const tokens = [...part.matchAll(TOKEN)];
  const out: Found[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i]![0];
    for (let size = Math.min(LONGEST.get(word) ?? 0, tokens.length - i); size > 0; size--) {
      const phrase =
        size === 1
          ? word
          : tokens
              .slice(i, i + size)
              .map((token) => token[0])
              .join(" ");
      const mark = LEXICON.get(phrase);
      if (!mark) continue;
      const last = tokens[i + size - 1]!;
      out.push({
        mark,
        word: phrase,
        end: last.index + last[0].length,
        before: tokens[i - 1]?.[0] ?? "",
        after: tokens[i + size]?.[0] ?? "",
      });
      i += size - 1;
      break;
    }
  }
  lastRead = { part, marks: out };
  return out;
}

const SOFT = new Set<Mark>(["it", "code", "name", "field"]);
const OPENS = new Set(["", "senior", "sr", "principal", "staff", "junior", "lead", "associate"]);

// The nearest word that says what is engineered, before the job's word or else after it.
function about(marks: readonly Found[], at: number): "soft" | "hard" | null {
  const onSite = marks.some(
    ({ mark, before }, i) => mark === "engineer" && (at < 0 || i === at) && ON_SITE.has(before),
  );
  const order = [...marks.slice(0, at).reverse(), ...marks.slice(at + 1)];
  for (const { mark } of order) {
    if (SOFT.has(mark)) return "soft";
    if (mark === "hard") return "hard";
  }
  return order.some(
    ({ mark, word }) =>
      mark === "wired" ||
      MONEY.has(word) ||
      (mark === "weak" && !(onSite && word.startsWith("infra"))),
  )
    ? "soft"
    : null;
}

export function technical(part: string): Technical | null {
  const marks = marksOf(part);
  const has = (...wanted: Mark[]) => marks.some(({ mark }) => wanted.includes(mark));
  let head = -1;
  marks.forEach(({ mark }, i) => {
    if (mark === "engineer" || mark === "developer") head = i;
  });
  const last = marks[head];
  // A field of study, not the job: "Professor of Mechanical Engineering".
  const field = last?.word === "engineering" || last?.word === "architecture";
  const soft = marks.slice(0, head).some(({ mark }) => SOFT.has(mark));
  const isOther = ({ mark, word, after }: Found, i: number) =>
    mark === "other" &&
    (i > head ? !(soft && TOPICS.has(word) && !STAFF.has(after)) : field && head > 0);
  if (last && !marks.some(isOther)) {
    const { end } = last;
    const of = last.mark === "developer" && has(...SOFT) ? "soft" : about(marks, head);
    if (last.mark === "developer") {
      if (MACHINES.has(last.before)) return { kind: "engineer", hard: true, sure: false, end };
      if (last.before === "automation" && of !== "soft")
        return { kind: "engineer", hard: of === "hard", sure: false, end };
      const words = [last.before, ...(of === "soft" ? [] : [...part.split(" "), last.after])];
      // "Developer Internship Program" is no program's developer.
      if (
        words.some((word) => NOT_CODE.has(word) && !(/^program/.test(word) && word !== last.before))
      )
        return null;
    }
    if (of === "soft" || (last.mark === "developer" && !of))
      return { kind: "software", hard: false, sure: has("name", "field"), end };
    return {
      kind: "engineer",
      hard: of === "hard",
      founding: FOUNDING.test(part),
      sure: false,
      end,
    };
  }
  if (LEADS_IT.test(part)) return { kind: "software", hard: false, sure: true, end: part.length };
  const named = marks.findIndex(({ mark }) => mark === "name");
  const other = marks.findLastIndex(
    ({ mark, word, after }, i) =>
      mark === "other" && !(named >= 0 && i > named && TOPICS.has(word) && !STAFF.has(after)),
  );
  const end = part.length;
  // "Executive Assistant to the CTO": the boss named is not the job.
  if (marks.some(({ mark, before }, i) => mark === "name" && i > other && !BOSS_OF.has(before)))
    return { kind: "software", hard: false, sure: true, end };
  const software =
    other < 0 &&
    (has("field") ||
      (has("wired") && !has("hard")) ||
      marks.some(({ mark, before }) => mark === "alone" && OPENS.has(before)) ||
      (has("it") && has("any", "keeper", "alone")) ||
      (has("code") && has("keeper", "alone")));
  return software ? { kind: "software", hard: false, sure: true, about: true, end } : null;
}

// What the title around an engineer says first: software in "Engineer II, Java", not in "Hardware Intern - Architecture, AI".
export const aboutWhat = (title: string): "soft" | "hard" | null =>
  about(marksOf(title), -1) ?? (MOBILE_TEAM.test(title) ? "soft" : null);
// "Staff Engineer, Mobile"; a "mobile engineer" also looks after buildings.
const MOBILE_TEAM = /\bengineer(?:ing)?(?: manager| lead)? mobile$/;

// Another job altogether: what follows is only what it is about ("Lecturer, AI for Programmers").
export const namesOther = (part: string): boolean =>
  marksOf(part).some(({ mark }) => mark === "other");

// The last chance for a title that names no kind of work anywhere: "SAP FI - Senior", "Azure + DevOps + GitHub".
export function saysSoftware(title: string): boolean {
  const marks = marksOf(title);
  if (marks.some(({ mark }) => mark === "other" || mark === "hard")) return false;
  const words = new Set(
    marks.filter(({ mark, word }) => SOFT.has(mark) && !VAGUE.has(word)).map(({ word }) => word),
  );
  return (
    marks.some(({ mark, word }) => mark === "name" || mark === "field" || PRODUCTS.has(word)) ||
    words.size > 1
  );
}

// A title that opens with a product alone: "SAP - Supply Chain Planning - Manager".
export const isProduct = (part: string): boolean =>
  part
    .split(" ")
    .every((word) => PRODUCTS.has(word) || /^(?:senior|consultant|&|and)$/.test(word)) &&
  marksOf(part).some(({ word }) => PRODUCTS.has(word));

export const namesHard = (part: string): boolean =>
  marksOf(part).some(({ mark }) => mark === "hard");

const FILLERS = set(
  "technical,vice,president,senior,sr,junior,jr,principal,staff,i,ii,iii,iv,1,2,3,of,the,and,&,global,regional,group,summer,winter,2027,2026,project,program,programme,business,process",
);
// Nothing but ranks and common words, so the next part may name the job: "Senior Manager, IT".
export function isGeneric(part: string): boolean {
  const marks = marksOf(part);
  return (
    marks.every(({ mark }) => mark !== "hard" && mark !== "other") &&
    [...part.matchAll(TOKEN)].every(([word]) => FILLERS.has(word) || LEXICON.has(word))
  );
}
