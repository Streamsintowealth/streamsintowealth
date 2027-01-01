/* Streams Into Wealth: one shared controller; no duplicate page handlers or API keys. */
(()=>{'use strict';
const DATA=window.SIW_DATA||{stocks:[],metadata:{},profiles:{},econ:[],releases:{},values:{}};
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bilingual=(simple,advanced)=>language==='simple'?(simple||advanced||''):(advanced||simple||'');
const pair=(s,a)=>({simple:s,advanced:a});
let language='simple',currentStock=null,sectorSelected='Information Technology',econFilter='All',leaderFilter='All',phaseSelected='Expansion',cycleStock=null;
try{language=localStorage.getItem('siw-language')==='advanced'?'advanced':'simple';}catch(_){/* local preferences unavailable */}
function setLanguage(next){language=next==='advanced'?'advanced':'simple';try{localStorage.setItem('siw-language',language)}catch(_){};$$('[data-simple][data-advanced]').forEach(el=>el.textContent=el.dataset[language]);$$('[data-simple-placeholder][data-advanced-placeholder]').forEach(el=>{el.placeholder=el.dataset[language+'Placeholder'];});$$('[data-simple-title][data-advanced-title]').forEach(el=>{el.title=el.dataset[language+'Title'];});const t=$('#languageToggle');if(t){let simple=language==='simple';t.setAttribute('aria-checked',String(simple));t.setAttribute('aria-label',`Simple language ${simple?'on':'off'}`);$('#toggleCaption').textContent=simple?'Simple':'Advanced';t.title=simple?'Simple wording is ON. Switch to advanced':'Simple wording is OFF. Switch to simple';}if(typeof pageRender==='function')pageRender();window.dispatchEvent(new CustomEvent('siw:language',{detail:{mode:language}}));}
let pageRender=()=>{};
function norm(s){return String(s||'').normalize('NFKD').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').replace(/\b(incorporated|inc|corporation|corp|co|holdings|company|limited|ltd|class a|class c)\b/g,' ').replace(/\s+/g,' ').trim();}
const aliases={'google':'GOOGL','alphabet':'GOOGL','delta':'DAL','delta airlines':'DAL','delta air lines':'DAL','ge vernova':'GEV','crowdstrike':'CRWD','nvidia':'NVDA','nvidia corp':'NVDA','service now':'NOW','meta':'META','facebook':'META','microsoft':'MSFT','apple':'AAPL','amazon':'AMZN','berkshire':'BRK-B'};
function findStock(q){q=String(q||'').trim();if(!q)return null;let normq=norm(q),code=aliases[normq]||q.toUpperCase().replace(/[^A-Z0-9.\-]/g,'');let byTicker=DATA.stocks.find(s=>s.symbol.toUpperCase()===code);if(byTicker)return {...byTicker,verified:true};let exact=DATA.stocks.find(s=>norm(s.name)===normq);if(exact)return {...exact,verified:true};let matches=DATA.stocks.filter(s=>norm(s.name).startsWith(normq)||norm(s.name).includes(' '+normq));if(matches.length){matches.sort((a,b)=>norm(a.name).length-norm(b.name).length);return {...matches[0],verified:true}}if(/^[A-Z]{1,5}(?:[.-][A-Z])?$/.test(q.toUpperCase())&&!/\s/.test(q))return {symbol:q.toUpperCase(),name:`${q.toUpperCase()} (unverified symbol)`,exchange:'',verified:false};return null;}
const allSectors=[
{key:'Information Technology',simple:'Businesses that make computer chips, software, phones and other technology.',advanced:'Semiconductors, enterprise software, IT services and technology hardware.',examples:'NVIDIA · Microsoft · Apple',etf:'XLK',policy:'AI rules, chip export restrictions and technology supply chains'},
{key:'Financials',simple:'Banks, insurers and businesses that help people borrow, save and invest.',advanced:'Banks, insurance, diversified financial services and capital markets.',examples:'JPMorgan · Goldman Sachs · Visa',etf:'XLF',policy:'Interest rates, banking rules and capital requirements'},
{key:'Health Care',simple:'Businesses that make medicines, medical tools, and health services.',advanced:'Pharmaceuticals, biotech, medical devices and healthcare providers.',examples:'Eli Lilly · UnitedHealth · AbbVie',etf:'XLV',policy:'Drug pricing, health coverage and product approvals'},
{key:'Energy',simple:'Businesses that find, produce, transport or sell oil and gas.',advanced:'Oil and gas production, midstream infrastructure and energy services.',examples:'Exxon Mobil · Chevron · ConocoPhillips',etf:'XLE',policy:'Drilling permits, energy policy and emissions standards'},
{key:'Industrials',simple:'Businesses that build, transport, manufacture, or operate important equipment.',advanced:'Aerospace, defense, industrial equipment, transportation, machinery and services.',examples:'GE Vernova · Caterpillar · Delta Air Lines',etf:'XLI',policy:'Tariffs, infrastructure spending and transportation rules'},
{key:'Consumer Discretionary',simple:'Things people choose to buy, like cars, restaurants and travel.',advanced:'Non-essential goods and services: retail, autos, travel and leisure.',examples:'Amazon · Tesla · Starbucks',etf:'XLY',policy:'Consumer taxes, tariffs and labor regulation'},
{key:'Consumer Staples',simple:'Everyday needs like food, toothpaste, groceries and household products.',advanced:'Essential household goods, food, beverages and food retail.',examples:'Walmart · Costco · Procter & Gamble',etf:'XLP',policy:'Food rules, import costs and consumer purchasing power'},
{key:'Communication Services',simple:'Businesses that help us communicate, watch videos, search or use social media.',advanced:'Interactive media, advertising, telecom networks and entertainment.',examples:'Alphabet · Meta · Netflix',etf:'XLC',policy:'Online privacy, antitrust and media/telecom regulations'},
{key:'Utilities',simple:'Companies that provide electricity, gas and water to homes and businesses.',advanced:'Electric and gas utilities, multi-utilities and water services.',examples:'NextEra Energy · Duke Energy · Southern Company',etf:'XLU',policy:'Power rates, grid rules and utility regulation'},
{key:'Real Estate',simple:'Businesses that own, rent, or manage property such as buildings and warehouses.',advanced:'Real estate investment trusts, property leasing and development.',examples:'Prologis · American Tower · Realty Income',etf:'XLRE',policy:'Interest rates, property taxes and zoning'},
{key:'Materials',simple:'Businesses that provide metals, chemicals and building ingredients.',advanced:'Metals, mining, chemicals, construction materials and packaging.',examples:'Freeport-McMoRan · Linde · Newmont',etf:'XLB',policy:'Mining permits, environmental rules and trade restrictions'}];
/* Names of official classifications stay recognizable; Simple adds an everyday explanation. */
const simpleSectorNames={
'Information Technology':'Technology (computer chips and software)',
'Financials':'Money and banking businesses',
'Health Care':'Health and medical businesses',
'Energy':'Oil, gas and energy businesses',
'Industrials':'Manufacturing, transport and equipment',
'Consumer Discretionary':'Optional purchases (cars, travel, shopping)',
'Consumer Staples':'Everyday necessities (food, household goods)',
'Communication Services':'Media, internet and phone businesses',
'Utilities':'Electricity, gas and water providers',
'Real Estate':'Property and building businesses',
'Materials':'Metals, chemicals and building supplies'};
const simpleIndustryNames={
'Application Software':'Software used to get work done',
'Automobile Manufacturers':'Businesses that make cars',
'Banks':'Banks',
'Broadline Retail':'Stores and online shops selling many products',
'Capital Markets':'Investment banking and trading businesses',
'Construction Machinery':'Companies making building equipment',
'Consumer Staples Distribution & Retail':'Stores and distributors of everyday goods',
'Heavy Electrical Equipment':'Companies making large electricity equipment',
'Interactive Media & Services':'Search, social media and online advertising',
'Multi-Sector Holdings':'Businesses that own several kinds of companies',
'Oil, Gas & Consumable Fuels':'Businesses producing and selling oil or gas',
'Passenger Airlines':'Companies that fly passengers',
'Pharmaceuticals':'Companies making medicines',
'Semiconductors':'Companies making computer chips',
'Systems Software':'Software that helps computers and networks run'};
function sectorLabel(key){return language==='simple'?(simpleSectorNames[key]||key):key;}
function industryLabel(key){return language==='simple'?(simpleIndustryNames[key]||plain(key)):key;}
const simpleStages={'Growth':'Growing quickly','Mature':'Established business','Cyclical':'Affected by economic ups and downs'};
function stageLabel(stage){if(language==='advanced')return stage;return String(stage||'').split(/\s*\/\s*/).map(v=>simpleStages[v]||plain(v)).join(' / ');}
const segmentNames={
'Subscription':'Regular paid software or services',
'Compute & Networking':'Computer chips and ways computers connect',
'Google Services':'Google Search, YouTube and other products',
'Google Cloud':'Online computing for organizations',
'Upstream':'Finding and producing oil and gas',
'Global Banking & Markets':'Helping businesses raise money and trade',
'Consumer & Community Banking':'Everyday banking for people',
'Family of Apps':'Facebook, Instagram and messaging apps',
'Data Center':'Powerful computers used by large organizations',
'Semiconductor solutions':'Computer chip products',
'Government':'Services for government customers',
'Power':'Equipment used to generate electricity',
'Automotive':'Cars and related services'};
function segmentLabel(name){return language==='simple'?(segmentNames[name]||plain(name)):name;}
const simplePolicyDescriptions={
'Information Technology':'Rules about AI, selling technology to other countries and getting computer parts.',
'Financials':'Changes in interest rates and rules for banks.',
'Health Care':'Rules about medicine prices, health coverage and approvals.',
'Energy':'Permissions to drill and rules about pollution.',
'Industrials':'Taxes on imported goods, government construction and transportation rules.',
'Consumer Discretionary':'Import costs, rules for workers and how much shoppers can spend.',
'Consumer Staples':'Food safety, costs of ingredients and household budgets.',
'Communication Services':'Rules for online privacy, competition and phone services.',
'Utilities':'Rules for electricity prices and power networks.',
'Real Estate':'Loan costs, property taxes and where buildings may be built.',
'Materials':'Mining permissions, pollution rules and trade costs.'};
const simpleEconomicNames={
'CPIAUCSL':'Prices families pay for everyday things (CPI)',
'CPILFESL':'Prices without food and energy (Core CPI)',
'PPIACO':'Prices businesses receive when selling goods (PPI)',
'PCEPI':'Prices for things people buy (PCE)',
'PCEPILFE':'Prices people pay, without food and energy (Core PCE)',
'UNRATE':'People looking for work who cannot find a job',
'PAYEMS':'Number of jobs at U.S. employers',
'ICSA':'People newly asking for unemployment benefits',
'GDPC1':'How much the economy produces (GDP)',
'INDPRO':'How much factories and mines produce',
'RSAFS':'How much shoppers spend at stores',
'FEDFUNDS':'Short-term interest rate set by the central bank',
'DGS10':'Interest rate on 10-year U.S. government bonds',
'DGS2':'Interest rate on 2-year U.S. government bonds',
'T10Y2Y':'Difference between long- and short-term bond rates',
'VIXCLS':'How much stock prices are expected to swing (VIX)',
'UMCSENT':'How consumers feel about the economy',
'MORTGAGE30US':'Average interest rate on a 30-year home loan',
'HOUST':'Number of new homes starting construction'};
function econLabel(item){return language==='simple'?(simpleEconomicNames[item.id]||item.name):item.name;}
const simpleLeaderGroups={'All':'Everyone','Federal':'U.S. national government','Congress':'U.S. lawmakers','States':'State governments','Central Banks':'Interest-rate decision makers','Regulators':'Agencies that enforce rules','World':'Other countries'};
function leaderGroupLabel(group){return language==='simple'?(simpleLeaderGroups[group]||group):group;}
const phaseSimple={'Expansion':'Growing economy (Expansion)','Peak':'Growth slows (Peak)','Contraction':'Economy shrinks (Contraction)','Recovery':'Economy improves (Recovery)'};
function phaseLabel(name){return language==='simple'?(phaseSimple[name]||name):name;}
function policyName(name){const map={'Congress legislation':'Bills and laws in Congress','Federal Register rules':'U.S. government rules','SEC issuer filings':'Company reports (SEC)'};return language==='simple'?(map[name]||name):name;}
function releaseName(name){if(language==='advanced')return name;let map={'Consumer Price Index':'Price changes (CPI)','Producer Price Index':'Prices businesses receive (PPI)','Employment Situation':'Monthly jobs and unemployment report','Gross Domestic Product':'How much the economy produces (GDP)','Personal Income and Outlays':'Income, spending and price report (PCE)','Retail Sales':'Store and shopping sales','FOMC Meeting':'Interest-rate policy meeting'};return map[name]||name;}
function getSector(st){return DATA.metadata[st.symbol]?.sector||DATA.profiles[st.symbol]?.sector||'';}
function getIndustry(st){return DATA.metadata[st.symbol]?.industry||DATA.profiles[st.symbol]?.industry||'';}
function getSectorDef(s){return allSectors.find(v=>v.key===s)||null;}
function companyLinks(st){let s=encodeURIComponent(st.symbol), slug=encodeURIComponent(st.symbol.toLowerCase());return [{name:'Yahoo Finance',url:`https://finance.yahoo.com/quote/${s}/`},{name:bilingual('Past stock prices on Yahoo','Yahoo price history'),url:`https://finance.yahoo.com/quote/${s}/history/`},{name:'Finviz',url:`https://finviz.com/quote.ashx?t=${s}`},{name:bilingual('Past prices on Stock Analysis','Stock Analysis / history'),url:`https://stockanalysis.com/stocks/${slug}/history/`},{name:bilingual('Company reports (SEC)','SEC filings'),url:`https://www.sec.gov/edgar/search/#/q=${s}`}];}
function linksHTML(links){return links.map(a=>`<a target="_blank" rel="noopener noreferrer" href="${escape(a.url)}">${escape(a.name)} ↗</a>`).join('');}
function describeProfile(st){let p=DATA.profiles[st.symbol],sect=getSectorDef(getSector(st));if(p)return language==='simple'?(p.simple||plain(p.advanced)||''):(p.advanced||p.simple||'');if(sect)return bilingual(`This company is listed among ${sect.key} businesses. ${sect.simple} A verified company-specific description is not yet saved—check its latest company report.`,`The issuer is classified within ${sect.key}. ${sect.advanced} An issuer-specific business narrative has not yet been verified from a recent annual report.`);return bilingual('A detailed business description is not available in the saved directory. Open the company filing to learn what it does.','No verified issuer business narrative is currently available. Consult the issuer’s latest SEC 10-K.');}
function segmentsFor(st){let p=DATA.profiles[st.symbol];if(!p?.segments?.length)return `<p class="muted">${escape(bilingual('Not yet confirmed for this business. The latest annual report lists its official business parts.','Reportable segments have not been validated for this issuer. Inspect Segment Information in the latest 10-K.'))}</p>`;return '<ol class="simple-list">'+p.segments.slice(0,8).map(x=>`<li><strong>${escape(segmentLabel(x[0]))}</strong> — ${escape(language==='simple'?plain(x[1]):x[1])}</li>`).join('')+'</ol>';}
/* Plain-language glossary for company filing terminology. Used only when Simple is ON.
   Official company names, stock symbols, source values and numerical data are never rewritten. */
const replacements=[
[/\brecurring (?:revenue|fees)\b/gi,'regular payments from customers'],
[/\bswitching costs\b/gi,'difficulty customers face when changing providers'],
[/\bnetwork effects\b/gi,'a service becoming more useful as more people use it'],
[/\bmarket share\b/gi,'portion of the market it serves'],
[/\bcustomer retention\b/gi,'keeping existing customers'],
[/\bintangible assets\b/gi,'valuable things such as brands and patents'],
[/\boperating margin(?:s)?\b/gi,'money left from sales after day-to-day costs'],
[/\bfree cash flow\b/gi,'cash left after major spending'],
[/\bcapital allocation\b/gi,'deciding how to use company money'],
[/\bcapital expenditure(?:s)?\b/gi,'spending on major equipment and buildings'],
[/\bdata centers?\b/gi,'buildings with powerful computers'],
[/\bsubscription-based\b/gi,'paid regularly'],
[/\bsubscription(?:s)?\b/gi,'regular paid plan'],
[/\brecurring\b/gi,'regular'],
[/\binfrastructure\b/gi,'essential equipment and systems'],
[/\bsoftware platforms?\b/gi,'connected software tools'],
[/\bplatforms?\b/gi,'tools and services'],
[/\benterprise\b/gi,'large business'],
[/\bsemiconductor(?:s)?\b/gi,'computer chip'],
[/\bmonetization\b/gi,'ways to earn money'],
[/\bintegration\b/gi,'connecting different tools'],
[/\bcyclical\b/gi,'affected by economic ups and downs'],
[/\bcapex\b/gi,'spending on major equipment'],
[/\bR&D\b/gi,'research and new product development'],
[/\bdebt refinancing\b/gi,'replacing old loans with new loans'],
[/\bbalance sheet\b/gi,'what a business owns and owes'],
[/\boperating leverage\b/gi,'how sales growth changes profits'],
[/\bbarriers to entry\b/gi,'things making it hard for new competitors'],
[/\bcompetitiveness\b/gi,'ability to compete'],
[/\bproprietary\b/gi,'owned or specially developed'],
[/\bcash generation\b/gi,'money the business brings in']
];
function plain(s){return replacements.reduce((text,[r,v])=>text.replace(r,v),s||'')}
function moatFor(st){let p=DATA.profiles[st.symbol];if(!p?.moat?.length)return `<p class="muted">${escape(bilingual('A company-specific advantage has not been reviewed. Look for loyal customers, special skills or strong brands in its filings.','No company-specific durable moat assessment has been established. Assess retention, intangible assets, cost advantage and network effects.'))}</p>`;return '<ul class="simple-list">'+p.moat.slice(0,5).map(x=>`<li><strong>${escape(language==='simple'?plain(x[0]):x[0])}</strong> — ${escape(language==='simple'?plain(x[1]):x[1])} <em>(check research for verification)</em></li>`).join('')+'</ul>';}
function stageFor(st){let p=DATA.profiles[st.symbol],stage=p?.stage;if(!stage)return bilingual('Growth stage not assessed yet; check several years of company sales and profits.','Issuer lifecycle classification unavailable; compare multi-year revenue, margins and capital allocation.');return language==='simple'?`${stageLabel(stage)} — This is an educated guess, not a confirmed fact.`:`${stage} — Qualitative lifecycle assessment; validate with revenue growth, reinvestment and free cash flow.`;}
/* The SWOT statements are explicitly research hypotheses, not audited company assertions. */
const swotTemplates={
'Passenger Airlines':{
S:[pair('Travelers recognize its routes and services.','Established route network and consumer brand recognition.'),pair('Airport relationships can make a network valuable.','Airport slots, hub scale and network density may support competitive positioning.'),pair('Repeat flyers may value loyalty rewards.','Frequent-flyer economics may support retention and ancillary revenue.'),pair('Business and vacation travelers create demand.','Diversified passenger segments may support demand.' )],
W:[pair('Fuel prices can quickly raise costs.','High sensitivity to jet fuel and operating costs.'),pair('Airplanes and airports are expensive to run.','Capital-intensive fleets and fixed operating expenses.'),pair('Bad weather can interrupt flights.','Weather and operational disruption exposure.'),pair('Borrowing can add pressure when money is tight.','Balance-sheet leverage and refinancing exposure.')],
O:[pair('More people traveling could increase demand.','Passenger traffic recovery and route expansion.'),pair('Better planes may use less fuel.','Fleet renewal and efficiency gains.'),pair('Partnerships can bring in more passengers.','Alliances and co-branded loyalty monetization.'),pair('International travel could expand routes.','International network growth potential.')],
T:[pair('Recessions can reduce travel spending.','Cyclicality of discretionary and corporate travel.'),pair('High oil prices can hurt profits.','Commodity-cost shocks can compress margins.'),pair('Competition can push ticket prices down.','Aggressive fare competition and capacity oversupply.'),pair('Government safety rules affect operations.','Aviation safety, labor and airport regulatory exposure.')]},
'Semiconductors':{
S:[pair('Chip design skills can be hard to copy.','Specialized semiconductor IP and design capability.'),pair('Software tools may help customers stay.','Ecosystem adoption and software compatibility.'),pair('Demand can grow as computing needs rise.','Structural demand from accelerated computing and data centers.'),pair('Research teams can create new products.','R&D intensity and product roadmaps.')],
W:[pair('Making chips relies on special factories.','Exposure to external fabrication and capacity constraints.'),pair('New chips cost a lot to develop.','High R&D expense and product-development cycles.'),pair('Large buyers can influence sales.','Customer concentration risk.'),pair('Demand for chips rises and falls.','Industry inventory and cyclical revenue exposure.')],
O:[pair('AI and data centers may need more chips.','AI infrastructure and data-center demand expansion.'),pair('New device categories create new markets.','Addressable market expansion into additional applications.'),pair('Better designs could win customers.','Next-generation product performance gains.'),pair('New customers may adopt products.','New design wins and ecosystem adoption.')],
T:[pair('Export rules can limit where chips are sold.','Semiconductor export controls and geographic restrictions.'),pair('Rivals may make faster or cheaper chips.','Technological substitution and competitive pricing.'),pair('Trade disputes can disrupt factories.','Geopolitical supply-chain and foundry exposure.'),pair('Customers can pause spending on equipment.','Hyperscaler capex cyclicality.')]} };
const sectorSWOT={
'Information Technology':[
['Technology and technical skills may attract customers.','Technical capabilities and software ecosystems may confer differentiation.'],['Some products become part of customers’ daily work.','Embedded workflows may create switching costs.'],['Customers may pay regularly for software or services.','Recurring revenue may enhance revenue visibility.']],
'Financials':[['Customer relationships may last for years.','Deposit and account relationships may support retention.'],['Scale can reduce the cost of serving clients.','Operating leverage and distribution scale may support margins.'],['Trusted brands may help attract deposits.','Reputation and funding franchise may be beneficial.']],
'Industrials':[['Special equipment can be difficult to replace.','Installed-base economics may create aftermarket demand.'],['Long customer contracts can provide work.','Backlog and long-cycle contracts may support visibility.'],['Experience in transport or manufacturing is valuable.','Operational scale and industrial know-how may be advantages.']],
'Communication Services':[['Large audiences can attract advertisers.','Audience scale may support advertising monetization.'],['Popular content can bring back viewers.','Engagement and content libraries may support retention.'],['Network reach can help products grow.','Network effects may improve distribution.']]};
const swotGeneral=[
[pair('Recognizable products or services may help keep customers.','Brand, product differentiation and retention may support demand.'),pair('Strong customer relationships could support sales.','Customer relationships may support revenue persistence.'),pair('Experience and equipment could be difficult to replace.','Specialized assets and expertise may improve competitive positioning.'),pair('A broad set of products could reduce dependence on one.','Product diversification may mitigate concentration risk.')],
[pair('Running this business may be expensive.','Operating and capital expenditure requirements may constrain margins.'),pair('Sales may depend on the economy.','Cyclical demand sensitivity may reduce visibility.'),pair('Some customers or suppliers may have too much influence.','Customer and supplier concentration may create bargaining risk.'),pair('Debt or expansion costs may strain finances.','Leverage and reinvestment needs may pressure cash flows.')],
[pair('New markets could bring more customers.','New geographic or product markets may expand addressable demand.'),pair('Better technology could improve services.','Technology investment may improve unit economics.'),pair('Partnerships might create new business.','Strategic partnerships may unlock distribution or cross-selling.'),pair('Growing demand could support sales.','Secular or cyclical demand drivers may support growth.')],
[pair('Competitors may lower prices.','Competitive intensity may compress pricing power.'),pair('New rules could raise costs.','Regulatory compliance may increase operating costs.'),pair('Economic weakness may reduce spending.','Macroeconomic contraction may weaken end-market demand.'),pair('Supply problems can interrupt operations.','Supply-chain disruption may constrain production or delivery.')]];
function getSWOT(st){let industry=getIndustry(st),s=getSector(st),template=swotTemplates[industry];if(template)return [template.S,template.W,template.O,template.T];let gen=swotGeneral.map(a=>a.slice());if(sectorSWOT[s])gen[0]=[...sectorSWOT[s].map(x=>pair(...x)),...gen[0]].slice(0,5);return gen.map(list=>list.slice(0,5));}
const policyBySector={
'Information Technology':[pair('Export restrictions may change which countries can buy certain technology.','Export controls can reduce overseas addressable markets.'),pair('New AI and privacy rules may change product costs.','AI governance, privacy and cybersecurity regulation may alter compliance costs.'),pair('Tariffs can affect the cost of imported components.','Trade tariffs may affect component costs and supply chains.')],
'Industrials':[pair('Government spending on infrastructure could create demand.','Infrastructure appropriations may stimulate industrial order books.'),pair('Trade tariffs could raise the price of parts.','Tariffs and domestic content rules can reshape procurement economics.'),pair('Safety and environmental standards may increase costs.','Compliance obligations may affect operating margins.')],
'Financials':[pair('Interest-rate decisions affect lending and borrowing.','Fed policy influences net interest margins and credit conditions.'),pair('Bank rules can limit how much companies lend.','Capital and liquidity regulation affect balance-sheet deployment.')],
'Health Care':[pair('Drug pricing and health insurance rules can change profits.','Reimbursement and drug-pricing policy can affect profitability.'),pair('Product approval decisions can create delays or opportunities.','FDA reviews and approvals influence commercialization.')],
'Energy':[pair('Drilling permits can affect energy supply.','Permitting regimes influence production and capital allocation.'),pair('Climate rules may change investment costs.','Emissions regulation can alter compliance capex.')],
'Communication Services':[pair('Privacy laws could change targeted ads.','Privacy and competition enforcement influence digital advertising.'),pair('Rules about online content may affect products.','Platform governance and telecom policy affect service delivery.')],
'Consumer Discretionary':[pair('Consumer taxes and tariffs can affect spending.','Consumption taxes and import tariffs can influence demand.'),pair('Wage rules could change operating costs.','Labor policy may alter operating expense structures.')],
'Consumer Staples':[pair('Food and safety rules may change costs.','Food and product safety regulation influences compliance.'),pair('Import policies can affect ingredient prices.','Trade policy affects sourcing economics.')],
'Utilities':[pair('Electricity prices are often reviewed by regulators.','Utility ratemaking can constrain allowed returns.'),pair('Grid policies can change investment needs.','Transmission and renewable mandates alter capital spending.')],
'Real Estate':[pair('Interest rates change the cost of buying property.','Monetary policy influences real estate discount and refinancing rates.'),pair('Local zoning shapes where buildings can be built.','Land-use and zoning rules influence development supply.')],
'Materials':[pair('Trade policies may change material prices.','Tariffs influence industrial metals and chemical trade flows.'),pair('Environmental permits may delay new mines or plants.','Permitting and environmental rules affect supply capacity.')],};
const SIW_SECTOR_ART={
  'Information Technology':'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 22h8M12 18v4"/>',
  'Financials':'<circle cx="12" cy="12" r="9"/><path d="M15 8c-2-2-6-1-6 2 0 3 6 1 6 5s-5 3-6 1M12 5v14"/>',
  'Health Care':'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  'Energy':'<path d="M12 2c2 4 6 7 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z"/><path d="M12 20c-2-2-2-4 0-7"/>',
  'Industrials':'<path d="M3 21V11l6 4v-4l6 4V7l6-4v18z"/><path d="M7 18h1m4 0h1m4 0h1"/>',
  'Consumer Discretionary':'<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M2 3h3l3 12h11l3-9H6"/>',
  'Consumer Staples':'<path d="M4 10h16l-2 11H6L4 10zm3-3 5-4 5 4M9 13v5m6-5v5"/>',
  'Communication Services':'<path d="M12 21v-9m-5 9h10M9 10a4 4 0 0 1 6 0M6 7a8 8 0 0 1 12 0M3 4a12 12 0 0 1 18 0"/>',
  'Utilities':'<path d="M13 2 4 13h7l-1 9 10-12h-7l0-8z"/>',
  'Real Estate':'<path d="M3 11 12 3l9 8v10H3zM9 21v-8h6v8"/>',
  'Materials':'<path d="m12 2 9 5-9 5-9-5 9-5zm-9 10 9 5 9-5M3 17l9 5 9-5"/>'
};
const SIW_SECTOR_SKINS={
'Information Technology':['#1c2c16','#95dfaf'],
'Financials':['#33270f','#f0cd84'],
'Health Care':['#13252f','#91c3e3'],
'Energy':['#35240d','#edc387'],
'Industrials':['#1d172b','#a79ac6'],
'Consumer Discretionary':['#162d2a','#87e9ee'],
'Consumer Staples':['#232c16','#c6de96'],
'Communication Services':['#21162d','#ae97c9'],
'Utilities':['#13232f','#9abcda'],
'Real Estate':['#2c161d','#c898a9'],
'Materials':['#332710','#f0ca84']};
function siwSectorSkin(key){return SIW_SECTOR_SKINS[key]||['#1c271e','#97ddb7'];}
function siwSectorIcon(key){const art=SIW_SECTOR_ART[key]||SIW_SECTOR_ART.Materials;return '<span class="siw-sector-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24">'+art+'</svg></span>';}
function renderMarkets(){const buttons=$('#sectorButtons'),detail=$('#sectorDetail');if(!buttons||!detail)return;buttons.innerHTML=allSectors.map(s=>{const tone=siwSectorSkin(s.key);return `<button type="button" class="sector-button siw-sector-card ${s.key===sectorSelected?'selected':''}" data-sector="${escape(s.key)}" aria-pressed="${s.key===sectorSelected}" style="--siw-sector-bg:${tone[0]};--siw-sector-color:${tone[1]}">${siwSectorIcon(s.key)}<span class="siw-sector-card-text">${escape(sectorLabel(s.key))}</span></button>`;}).join('');const item=getSectorDef(sectorSelected);const tone=siwSectorSkin(item.key);detail.style.setProperty('--siw-sector-bg',tone[0]);detail.style.setProperty('--siw-sector-color',tone[1]);detail.innerHTML=`<div class="siw-sector-detail-head">${siwSectorIcon(item.key)}<h3>${escape(sectorLabel(item.key))}</h3></div><p>${escape(bilingual(item.simple,item.advanced))}</p><p><strong>${escape(bilingual('Examples of companies:','Representative issuers:'))}</strong> ${escape(item.examples)}</p><p><strong>${escape(bilingual('Government issues to watch:','Relevant policy exposures:'))}</strong> ${escape(bilingual(simplePolicyDescriptions[item.key],item.policy))}</p><div class="source-links"><a target="_blank" rel="noopener" href="https://finviz.com/map.ashx?t=sec">${escape(bilingual('See the Finviz picture of market sectors','Finviz sector map'))} ↗</a><a target="_blank" rel="noopener" href="https://finance.yahoo.com/sectors/">${escape(bilingual('See business groups on Yahoo','Yahoo sectors'))} ↗</a><a target="_blank" rel="noopener" href="https://www.sectorspdrs.com/">${escape(bilingual('Funds grouped by business type','Sector ETFs'))} ↗</a></div>`;$$('.sector-button',buttons).forEach(btn=>btn.addEventListener('click',()=>{sectorSelected=btn.dataset.sector;refreshSector(true)}));}
const econCats=['All','Inflation','Labor','Growth','Rates','Sentiment','Housing'];
const econCatNames={'All':pair('All','All'),'Inflation':pair('Prices','Inflation'),'Labor':pair('Jobs','Labor market'),'Growth':pair('Growth','Economic growth'),'Rates':pair('Interest rates','Interest rates'),'Sentiment':pair('Confidence','Sentiment'),'Housing':pair('Homes','Housing')};
const leadersDirectory=[
{id:'trump',name:'Donald J. Trump',role:'President of the United States',region:'United States',group:'Federal',keywords:'president white house tariff trade ai taxes economy executive',simple:'Runs the executive branch and sets federal policy priorities. Laws and budgets also require Congress.',advanced:'Heads the federal executive branch, directs executive agencies and advances policy priorities, subject to constitutional and legislative constraints.',url:'https://www.whitehouse.gov/administration/'},
{id:'vance',name:'JD Vance',role:'Vice President of the United States',region:'United States',group:'Federal',keywords:'vice president senate executive',simple:'Supports the president and can break tie votes in the Senate.',advanced:'Serves as vice president and president of the Senate, including tie-breaking votes.',url:'https://www.whitehouse.gov/administration/'},
{id:'warsh',name:'Kevin Warsh',role:'Chair of the Federal Reserve',region:'United States',group:'Central Banks',keywords:'fed warsh chair powell federal reserve monetary interest rates inflation stocks',simple:'Leads the U.S. central bank board and helps guide interest-rate policy.',advanced:'Chairs the Federal Reserve Board and FOMC, influencing monetary policy, rates and financial conditions.',url:'https://www.federalreserve.gov/aboutthefed/bios/board/warsh.htm'},
{id:'moore',name:'Wes Moore',role:'Governor of Maryland',region:'Maryland, USA',group:'States',keywords:'wes moore maryland governor budget taxes transportation education',simple:'Leads Maryland’s state government, proposes budgets, and can sign or veto state laws.',advanced:'Heads Maryland’s executive branch and advances fiscal, regulatory and legislative priorities.',url:'https://governor.maryland.gov/'},
{id:'hochul',name:'Kathy Hochul',role:'Governor of New York',region:'New York, USA',group:'States',keywords:'new york governor taxes housing education',simple:'Leads New York State and proposes state spending and policy changes.',advanced:'Directs New York’s executive administration and statewide fiscal/regulatory policy.',url:'https://www.governor.ny.gov/'},
{id:'newsom',name:'Gavin Newsom',role:'Governor of California',region:'California, USA',group:'States',keywords:'california governor climate technology environmental ai',simple:'Leads California’s state government and helps shape its budgets and rules.',advanced:'Directs California executive agencies and influences tax, climate and technology regulation.',url:'https://www.gov.ca.gov/'},
{id:'senate',name:'Current U.S. Senators',role:'U.S. Senate directory',region:'All U.S. states',group:'Congress',keywords:'senator senators congress senate laws federal state who is my senator',simple:'Find the senators from your state and the bills they work on.',advanced:'Official roster of incumbent U.S. senators, legislative responsibilities and contacts.',url:'https://www.senate.gov/senators/'},
{id:'house',name:'Current U.S. Representatives',role:'U.S. House directory',region:'All U.S. states',group:'Congress',keywords:'house representatives congress congressman congresswoman district find representative',simple:'Find the member of the House who represents a U.S. area.',advanced:'Locate House members by congressional district through the official House directory.',url:'https://www.house.gov/representatives/find-your-representative'},
{id:'governors',name:'All U.S. Governors',role:'State governor directory',region:'All U.S. states',group:'States',keywords:'all governors state governors america local states',simple:'Look up who runs each state government.',advanced:'National Governors Association roster of incumbent state and territorial executives.',url:'https://www.nga.org/governors/'},
{id:'ncsl',name:'State Legislatures',role:'State legislative leader directory',region:'All U.S. states',group:'States',keywords:'state senator legislature bill assembly local law',simple:'Find state lawmakers who write and vote on state laws.',advanced:'State legislative leadership rosters and organizational information.',url:'https://www.ncsl.org/legislative-leaders/state-legislative-leaders'},
{id:'fed',name:'Federal Reserve Board',role:'Central bank directory',region:'United States',group:'Central Banks',keywords:'fed FOMC Jerome Powell Kevin Warsh monetary inflation unemployment interest rate financial system',simple:'Meet the people who help decide U.S. interest-rate policy.',advanced:'Official Federal Reserve Board biographies and FOMC membership.',url:'https://www.federalreserve.gov/aboutthefed/bios/board/'},
{id:'treasury',name:'U.S. Treasury',role:'Federal financial policy',region:'United States',group:'Federal',keywords:'treasury bond debt dollar tax sanctions budget finance',simple:'Handles federal borrowing, government money, and financial sanctions.',advanced:'The Treasury manages federal financing and administers financial policy and sanctions.',url:'https://home.treasury.gov/about/general-information/officials'},
{id:'sec',name:'U.S. Securities and Exchange Commission',role:'Securities market regulator',region:'United States',group:'Regulators',keywords:'SEC stocks investor protection disclosure insider market financial rules',simple:'Makes rules for stock markets and protects investors.',advanced:'Federal securities regulator responsible for disclosure, market conduct and investor protection.',url:'https://www.sec.gov/about/commissioners'},
{id:'trade',name:'U.S. Trade Representative',role:'Trade and tariff policy',region:'United States',group:'Federal',keywords:'tariffs imports exports trade china duties negotiations international',simple:'Helps negotiate trade agreements and shape trade policies.',advanced:'USTR coordinates U.S. trade negotiations and trade policy implementation.',url:'https://ustr.gov/about-us'},
{id:'uk',name:'UK Prime Minister',role:'Head of the UK government',region:'United Kingdom',group:'World',keywords:'uk british england london prime minister leader world policies',simple:'Leads the United Kingdom’s government and sets national priorities.',advanced:'Head of government responsible for UK ministerial policy and executive administration.',url:'https://www.gov.uk/government/ministers/prime-minister'},
{id:'eu',name:'European Commission',role:'European Union executive leadership',region:'European Union',group:'World',keywords:'EU europe commission ursula von der leyen trade carbon ai rules policy',simple:'Helps propose and carry out rules affecting European countries.',advanced:'EU executive institution proposing legislation and implementing Union policy.',url:'https://commission.europa.eu/about/organisation/college-commissioners_en'},
{id:'canada',name:'Government of Canada',role:'Canadian federal leadership',region:'Canada',group:'World',keywords:'canada prime minister north america trade tariffs oil',simple:'Find the leaders responsible for Canada’s national policies.',advanced:'Official directory for Canadian federal executive leadership.',url:'https://www.canada.ca/en/government/ministers.html'},
{id:'china',name:'Government of China',role:'China central government directory',region:'China',group:'World',keywords:'china chinese president premier tariffs exports semiconductors global',simple:'See government information about China and its policies.',advanced:'Official central-government portal for the People’s Republic of China.',url:'https://english.www.gov.cn/'},
{id:'japan',name:'Government of Japan',role:'Japanese cabinet directory',region:'Japan',group:'World',keywords:'japan japanese prime minister cabinet trade yen semiconductors',simple:'Find information on Japan’s national leaders.',advanced:'Official cabinet and executive-policy information.',url:'https://japan.kantei.go.jp/'},
{id:'india',name:'Government of India',role:'Indian executive leadership',region:'India',group:'World',keywords:'india indian prime minister trade services markets',simple:'Find information on India’s leaders and their government priorities.',advanced:'Official executive portal for India’s national leadership.',url:'https://www.pmindia.gov.in/en/'}];
const leaderGroups=['All','Federal','Congress','States','Central Banks','Regulators','World'];
function renderLeaders(){const list=$('#leaderResults'),filters=$('#leaderFilters');if(!list)return;filters.innerHTML='<select id="leaderGroupSelect" aria-label="Filter leaders by role">'+leaderGroups.map(g=>`<option value="${g}" ${g===leaderFilter?'selected':''}>${escape(leaderGroupLabel(g))}</option>`).join('')+'</select>'+leaderGroups.map(g=>`<button type="button" class="${g===leaderFilter?'selected':''}" data-leader-filter="${g}" aria-pressed="${g===leaderFilter}">${escape(leaderGroupLabel(g))}</button>`).join('');let q=norm($('#leaderQuery').value);const entries=leadersDirectory.filter(x=>(leaderFilter==='All'||x.group===leaderFilter)&&(!q||norm([x.name,x.role,x.region,x.group,x.keywords,x.simple,x.advanced].join(' ')).includes(q)));$('#leaderStatus').textContent=entries.length?`${entries.length} ${bilingual('matching people or offices','matching records')}`:bilingual('No exact match. Try a job title or country, or use the official directories.','No local directory match; broaden the role or jurisdiction.');list.innerHTML=entries.length?entries.map(x=>`<article class="leader-card"><span class="pill">${escape(leaderGroupLabel(x.group))} · ${escape(x.region)}</span><h3>${escape(x.name)}</h3><strong>${escape(language==='simple'?plain(x.role):x.role)}</strong><p>${escape(bilingual(x.simple,x.advanced))}</p><a href="${escape(x.url)}" target="_blank" rel="noopener">${escape(bilingual('Check current office / source','Official government source'))} ↗</a></article>`).join(''):`<div class="panel"><h3>${escape(bilingual('Search a broader term','No direct directory match'))}</h3><p>${escape(bilingual('Try “governor,” “Fed,” “New York,” “tariffs” or another place or job.','Search by jurisdiction, office title or policy category.'))}</p><a href="https://www.usa.gov/elected-officials" target="_blank" rel="noopener">${escape(bilingual('Find U.S. officials','U.S. government official finder'))} ↗</a></div>`;$$('[data-leader-filter]').forEach(b=>b.addEventListener('click',()=>{leaderFilter=b.dataset.leaderFilter;renderLeaders()}));$('#leaderGroupSelect').onchange=e=>{leaderFilter=e.target.value;renderLeaders();$('#leaderGroupSelect').focus()};trimLeaders(list);const powers=$('#leaderPowers');powers.innerHTML=[pair('President: leads federal agencies and proposes policies.','Executive branch: oversees agencies and implements law.'),pair('Congress: writes and votes on federal laws and budgets.','Legislature: exercises lawmaking and appropriations authority.'),pair('Federal Reserve: makes key monetary-policy decisions.','Central bank: sets monetary-policy stance to meet its mandate.'),pair('Governors: lead state governments and budgets.','State executives: implement state law and fiscal policy.'),pair('Regulators: enforce rules for specific industries.','Agencies: supervise sectors and enforce delegated regulation.'),pair('Foreign leaders: affect international trade and relations.','International executives: shape trade, diplomacy and regulatory policy.')].map(p=>`<div class="power">${escape(bilingual(p.simple,p.advanced))}</div>`).join('');}
const sectorPoints={"Information Technology":[["Specialized technology and engineering","Products can become outdated quickly","More businesses adopting digital tools","Cybersecurity risks and faster competitors"],["Specialized technology and engineering","Fast-changing products","Growing demand for digital tools","Cyberattacks and competing products"]],"Industrials":[["Established operations and customer relationships","High equipment and operating costs","Infrastructure and transportation investment","Fuel prices and weaker business spending"],["Experience delivering services","Expensive equipment and operations","More infrastructure spending","Higher fuel costs and fewer orders"]],"Consumer Discretionary":[["Recognizable products and customer demand","Sales can weaken when consumers cut spending","Growing customer markets and new products","Inflation and stronger competitors"],["Products people choose to buy","Sales fall when people spend less","More customers and new products","Higher prices and competition"]],"Financials":[["Customer relationships and distribution","Credit losses and funding sensitivity","New lending and payment services","Rate changes and tighter regulation"],["Customers and established services","Loans may not get repaid","More ways to lend or process payments","Interest rates and new rules"]],"Energy":[["Production assets and industry expertise","Capital-intensive operations","Energy demand and infrastructure projects","Commodity price volatility and policy shifts"],["Energy assets and experience","Very expensive operations","More energy demand","Changing oil and gas prices"]],"Health Care":[["Specialized products and expertise","High research and compliance costs","Demand for treatments and services","Approval, pricing and reimbursement changes"],["Medical products and experience","Research and rules can cost a lot","More need for care","New rules about medicine and payments"]],"Communication Services":[["Customer networks and content distribution","Intense competition and spending needs","Digital advertising and streaming growth","Privacy and platform regulation"],["Customers and ways to reach them","Many competitors","More online ads and entertainment","Rules about privacy and online services"]],"Consumer Staples":[["Recurring demand for everyday essentials","Thin margins and input costs","New markets and product lines","Ingredient costs and retailer competition"],["People need everyday products","Making products can cost more","Selling to more people","Higher supply costs and competitors"]],"Utilities":[["Essential service and regulated infrastructure","High debt and infrastructure expenses","Grid modernization and electricity demand","Rate decisions and extreme weather"],["People need electricity and water","Building and fixing systems costs a lot","More electricity demand","Storms and rules about prices"]],"Real Estate":[["Property assets and rental relationships","Debt and maintenance expenses","Demand for space and property improvements","Higher borrowing costs and vacancies"],["Buildings and rental customers","Loans and repairs cost money","More people renting space","High interest rates and empty buildings"]],"Materials":[["Production assets and supply relationships","Exposure to commodity price cycles","Infrastructure and manufacturing demand","Input costs and environmental regulation"],["Materials and business customers","Prices of raw materials change","More building and manufacturing","Higher costs and new rules"]]};
const simplePairs={
 S:[['Established products or services','Products or services customers already use'],['Experience delivering at scale','Experience serving many customers'],['Existing customer relationships','Customers who already know the company'],['Business resources and expertise','People, tools and knowledge the company has']],
 W:[['Dependence on major suppliers or customers','Depending too much on a few suppliers or customers'],['Cost pressures on profitability','Costs that may reduce profit'],['Execution risk for new projects','New projects may not go as planned'],['Limited diversification in some markets','Too much dependence on one business area']],
 O:[['Expansion into adjacent markets','Selling to new types of customers'],['Potential for new products or services','Creating new things to sell'],['Industry demand growth','More people may want what it sells'],['Operational efficiency improvements','Finding cheaper or faster ways to work']],
 T:[['Competitive pricing and innovation','Other companies offering better or cheaper products'],['Economic slowdown and weaker demand','Customers spending less during a slowdown'],['Regulatory or policy changes','New government rules could affect the company'],['Supply-chain disruption','Problems getting needed parts or supplies']]
};
const policies={
 'Industrials':['Infrastructure spending','Trade tariffs','Transportation and labor rules'],
 'Information Technology':['AI and data privacy rules','Export controls','Cybersecurity rules'],
 'Energy':['Energy permitting','Environmental standards','Trade and sanctions'],
 'Financials':['Bank capital rules','Interest-rate policy','Consumer protections'],
 'Health Care':['Drug pricing','FDA approvals','Health insurance policy'],
 'Consumer Discretionary':['Consumer taxes','Import tariffs','Labor rules'],
 'Communication Services':['Privacy regulation','Competition policy','Telecommunications rules'],
 'Utilities':['Utility rate decisions','Grid investment policy','Energy standards'],
 'Real Estate':['Housing policy','Property taxes','Borrowing rates'],
 'Materials':['Mining permits','Tariffs','Environmental standards'],
 'Consumer Staples':['Food safety','Agricultural trade','Consumer protection']
};


const page=document.body.dataset.page, params=new URLSearchParams(location.search), E=escape,T=bilingual
const section=({opportunities:'research','industry-web':'markets',leaders:'news'})[page]||page,primary=['index','research','markets','econ','news'], pages={index:'Home',research:'Research',opportunities:'Compare',markets:'Markets',econ:'Economy','industry-web':'Industry web',leaders:'Policy & leaders',news:'World & policy'}
const paths={index:'M3 10L12 3L21 10V21H15V14H9V21H3Z',research:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',opportunities:'M4 6H20L16 2M20 18H4L8 22M6 10V14M12 9V15M18 10V14',markets:'M3 4V20H21M6 14L11 9L15 12L21 5M16 5H21V10',econ:'M3 21H21M5 17V10H8V17ZM11 17V4H14V17ZM17 17V8H20V17Z',leaders:'M2 9L12 3L22 9ZM3 21H21M6 12V18M12 12V18M18 12V18',news:'M5 3H20V20H5ZM8 7H17M8 11H17M8 15H13','industry-web':'M10 11L6 7M14 11L18 7M12 14V18M7 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0M21 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0M14 20a2 2 0 1 1-4 0a2 2 0 1 1 4 0',more:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',save:'M5 3H19V21L12 16L5 21Z'}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sw.'+key)??'null')??fallback}catch{return fallback}}
let timer
function notice(str){clearTimeout(timer);$('#notice').textContent=str;timer=setTimeout(()=>$('#notice').textContent='',2800)}
function put(k,v){try{localStorage.setItem('sw.'+k,JSON.stringify(v));return true}catch{notice('Saving is unavailable in this browser.');return false}}
const stock=s=>DATA.stocks.find(x=>x.symbol===s), ticker=s=>/^[A-Z]{1,6}([.-][A-Z])?$/.test(s||'')
const url=s=>'research.html?symbol='+encodeURIComponent(s), chip=s=>`<a class="tag" href="${url(s)}">${E(s)}</a>`
const last=()=>get('recent',[]).find(ticker)||'NVDA', requested=(params.get('symbol')||params.get('ticker')||'').toUpperCase()
const symbol=ticker(requested)?requested:last(), here=()=>window.mapSymbol||window.compareSymbol||symbol
function record(s){put('recent',[s,...get('recent',[]).filter(i=>i!==s)].slice(0,8))}
function ext(h,t){return `<a class="ext" target="_blank" rel="noopener noreferrer" href="${E(h)}">${E(t)} ↗</a>`}
function nav(keys){return keys.map(k=>`<a ${k===section?'aria-current="page"':''} href="${k}.html${['research','industry-web','opportunities'].includes(k)?'?symbol='+encodeURIComponent(here()):''}">${icon(k)}${pages[k]}</a>`).join('')}
const logo=`<a href="index.html" class="brand"><img src="mark.webp" alt=""><b>Streams <span>Into Wealth</span></b></a>`

const guideButton='<button type="button" data-guide>New to markets? <b>Start here →</b></button>'
const pathsForBeginners=[
 ['research','What does a company do?','overview'],
 ['markets','What could help or hurt a company?','swot'],
 ['opportunities','How do two companies compare?','compare'],
 ['markets','How are businesses grouped?','markets.html'],
 ['econ','What’s happening to prices, jobs and rates?','economy'],
 ['industry-web','How are companies connected?','web'],
 ['leaders','Who makes rules that affect businesses?','leaders.html'],
 ['news','What’s in the news?','news.html']
]
function openGuide(){
 const links=pathsForBeginners.map(([ic,question,where])=>{
  const tag=where.endsWith('.html')?'a':'button'
  return `<${tag} ${tag==='a'?'href="'+where+'"':'data-goal="'+where+'"'}>${icon(ic)}<span>${E(question)}</span><i>›</i></${tag}>`
 }).join('')
 modal('Where should I start?',`<div class="guide">
 <details class="basics"><summary>What is a stock?</summary><p>A stock is a share of ownership in a business. Its price can rise or fall. Start with a company you know and find out how it makes money.</p><button data-goal="overview">Look up a company →</button></details>
 <div class="questions">${links}</div>
 <p class="caption">Simple uses everyday words. Switch to Advanced when you want the financial terms.</p></div>`)
 pop.scrollTop=0
}
function chooseGoal(route){
 const back='<button class="goBack" data-guide>← All questions</button>'
 if(route==='economy'){
 modal('Explore the economy',`<div class="guide">${back}<div class="questions">
 ${[['Are prices rising?','CPIAUCSL'],['What’s the unemployment rate?','UNRATE'],['Are employers adding jobs?','PAYEMS'],['How are interest rates changing?','FEDFUNDS'],['Is the economy growing?','GDPC1']].map(([q,id])=>`<a href="econ.html?id=${id}"><span>${q}</span><i>›</i></a>`).join('')}
 <a href="econ.html#calendar"><span>When is the next report?</span><i>›</i></a></div></div>`)
 }else{
 const dest=s=>route==='web'?'industry-web.html?symbol='+s:url(s)+(route==='compare'?'&with=':'')+'#'+route
 const examples=[...new Set([here(),...get('saved',[]),'MSFT','DAL','WMT'])].filter(s=>ticker(s)&&stock(s)&&DATA.profiles[s]).slice(0,3)
 modal(route==='compare'?'Choose your first company':'Choose a company',`<div class="guide">${back}
 <p>Type a name you know. A ticker is a company’s short stock code, like AAPL for Apple.</p>
 ${searchBox('guideQ','Company name')}
 <h3>${get('recent',[]).length?'Recent and example companies':'Try an example'}</h3>
 <div class="questions">${examples.map(s=>`<a href="${dest(s)}"><span>${E(nameOf(s))}</span><small>${E(s)} →</small></a>`).join('')}</div></div>`)
 wire('guideQ',s=>{pop.close();location.href=dest(s)},false)
 }
 pop.scrollTop=0
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-guide]'))return openGuide()
 let goal=e.target.closest('[data-goal]')
 if(goal)return chooseGoal(goal.dataset.goal)
 if(e.target.closest('dialog a[href]'))pop.close()
})
const lookups=[
 [/\b(inflation|prices rising|rising prices|cost of living|consumer prices|cpi)\b/,'Inflation · Consumer Price Index','econ.html?id=CPIAUCSL'],
 [/\b(interest rates?|fed rates?|rates|borrowing costs?)\b/,'Interest rates · Federal funds','econ.html?id=FEDFUNDS'],
 [/\b(unemployment|jobless|out of work)\b/,'Unemployment rate','econ.html?id=UNRATE'],
 [/\b(jobs?|hiring|payrolls?)\b/,'Jobs · Payrolls','econ.html?id=PAYEMS'],
 [/\b(gdp|economic growth|economy growing)\b/,'Economic growth · Real GDP','econ.html?id=GDPC1'],
 [/\b(recession|cycle|economic stage)\b/,'Economic cycle checklist','markets.html#cycle-checklist'],
 [/\b(sectors?|industries|markets)\b/,'Explore the 11 sectors','markets.html'],
 [/\b(leaders?|politics|policy|government|laws?)\b/,'Policy & leaders','leaders.html'],
 [/\b(calendar|release dates?|reports?)\b/,'Economic release calendar','econ.html#calendar'],
 [/\b(news|headlines)\b/,'News desk','news.html'],
 [/\b(economy|economic data)\b/,'Explore the economy','econ.html'],
 [/\b(swot|risks?|strengths?|weaknesses|threats?|pros and cons|help or hurt|go wrong)\b/,'What could help or hurt a company?','swot'],
 [/\b(compare|comparison|versus|vs)\b/,'Compare companies','compare'],
 [/\b(stock price|charts?|price history)\b/,'Explore a stock chart','charts'],
 [/\b(earnings|profit|financials?|revenue)\b/,'Company financials','financials'],
 [/\b(industry web|connections?|connected)\b/,'Company connections','web'],
 [/\b(company|research|look up a stock|what does a business do|what does a do)\b/,'Look up a company','overview'],
 [/\b(basics|start here|beginner|what is a stock|help)\b/,'New to markets? Start here','start']
]
function shortcuts(q){
 if(!q)return []
 const hits=lookups.filter(x=>x[0].test(q))
 const task=hits.find(x=>!x[2].includes('.html'))
 if(task){
 const route=task[2]
 const names=q.replace(task[0],' ').split(/\s+(?:and|vs|versus)\s+|\s{2,}/).map(x=>x.trim()).filter(Boolean)
 const found=[...new Set(names.map(x=>Object.hasOwn(aliases,x)?aliases[x]:DATA.stocks.find(o=>o.symbol===x.toUpperCase()||norm(o.name)===x)?.symbol).filter(Boolean))]
 if(found.length&&route!=='start'){
 let dest=route==='web'?'industry-web.html?symbol='+found[0]:url(found[0])+(route==='compare'&&found.length>1?'&with='+found.slice(1,3).join(','):'')+'#'+route
 return [[found[0],route==='swot'?'Strengths & risks':route==='compare'?'Compare companies':task[1],dest]]
 }
 }
 return hits.slice(0,2).map(x=>[x[2].includes('.html')?'Explore':'Guide',x[1],x[2].includes('.html')?x[2]:'goal:'+x[2]])
}


function navigation(){
 $('#rail').innerHTML='<div class="saved"></div>';
 $('#dock').innerHTML=nav(primary).replace('World & policy','World');
 const bar=$('#desktopNav');if(bar)bar.innerHTML=nav(primary);
 updateSaved()
}
function updateSaved(){let items=get('saved',[]);$('.saved').innerHTML=items.map(chip).join('')}
const pop=$('#pop')
function modal(title,content){pop.innerHTML=`<div class="row between"><h2 id="pt">${E(title)}</h2><button aria-label="Close" id="close">✕</button></div>${content}`;pop.setAttribute('aria-labelledby','pt');$('#close').onclick=()=>pop.close();pop.showModal()}
pop.onclick=e=>{if(e.target===pop&&e.clientX<pop.getBoundingClientRect().left)pop.close()}
$('#privacy').onclick=()=>{modal('Local data','<p>Saved companies, notes, comparison figures, cycle stage changes, recent searches and display choices stay in this browser on this device. Anyone using this browser profile can read them.</p><button id="erase">Clear saved workspace</button>');$('#erase').onclick=()=>{if(confirm('Delete saved research, recent companies and preferences from this browser?')){Object.keys(localStorage).filter(k=>k.startsWith('sw.')||['siw-language','stockcheck-language'].includes(k)).forEach(k=>localStorage.removeItem(k));sessionStorage.removeItem('siw-cycle-estimate');location.href='index.html'}}}
navigation()
function searchBox(id,label){return `<form class="finder" id="${id}" role="search">${icon('research')}<input type="search" placeholder="${label}" autocomplete="off" aria-label="${label}"><button>Search</button><div class="matches" hidden></div></form>`}
function wire(id,action=s=>location.href=url(s),global=true){
 const form=$('#'+id),field=$('input',form),box=$('.matches',form)
 let results=[]
 function show(){
 let v=field.value.trim(),q=norm(v),code=(Object.hasOwn(aliases,q)?aliases[q]:v).toUpperCase()
 results=DATA.stocks.filter(o=>o.symbol===code||q&&(o.symbol.startsWith(code)||norm(o.name).includes(q))).sort((a,b)=>Number(b.symbol===code)-Number(a.symbol===code)||Number(b.symbol.startsWith(code))-Number(a.symbol.startsWith(code))).slice(0,6).map(o=>[o.symbol,o.name])
 if(global&&q)results.push(...DATA.econ.filter(o=>norm(o.name+' '+o.id).includes(q)).slice(0,3).map(o=>['Economy',o.name,'econ.html?id='+o.id]),...allSectors.filter(x=>norm(x.key).includes(q)).map(o=>['Sector',o.key,'markets.html?sector='+encodeURIComponent(o.key)]))
 if(global){
 const extras=shortcuts(q||v.toLowerCase()).filter(r=>!results.some(x=>x[2]===r[2]))
 if(!stock(code))results.unshift(...extras)
 else results.push(...extras)
 }
 if(!results.length&&ticker(code)&&id!=='guideQ')results=[[code,'Check unlisted symbol']]
 box.hidden=!v;box.innerHTML=results.map(([s,n],i)=>`<button type="button" data-i="${i}"><b>${E(s)}</b>${E(n)}</button>`).join('')||'<p>No matches. Try the ticker or a shorter name.</p>'
 }
 function select(i){let r=results[i];if(!r)return;box.hidden=true;if(r[2]?.startsWith('goal:')){let goal=r[2].slice(5);field.value='';goal==='start'?openGuide():chooseGoal(goal);return}
 if(form.closest('dialog')&&pop.open)pop.close()
 if(r[2])location.href=r[2];else{field.value='';action(r[0])}}
 field.oninput=show;field.onfocus=show;box.onclick=e=>{let b=e.target.closest('button');if(b)select(b.dataset.i)}
 form.onsubmit=e=>{e.preventDefault();if(field.value.trim()){show();select(0)}else field.focus()}
 form.onkeydown=e=>{if(e.key==='Escape')box.hidden=true;if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();let a=[field,...$$('button',box)];a[(a.indexOf(e.target)+(e.key==='ArrowDown'?1:a.length-1))%a.length].focus()}}
 form.onfocusout=e=>{if(!form.contains(e.relatedTarget))setTimeout(()=>{if(!form.contains(document.activeElement))box.hidden=true},150)}
}
$('#bar').innerHTML=logo+'<nav id="desktopNav" aria-label="Main navigation">'+nav(primary)+'</nav>'+searchBox('globalQ','Search a company or topic, like inflation')+'<button class="magnify" aria-label="Search">'+icon('research')+'</button>'
wire('globalQ')
$('.magnify').onclick=()=>{modal('Search',searchBox('phoneQ','Company or topic'));wire('phoneQ');$('#phoneQ input').focus()}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(pop.open)return;if(page==='index')$('#heroQ input').focus();else if($('#globalQ').offsetWidth)$('#globalQ input').focus();else $('.magnify').click()}})
window.siwMode=()=>language
$('#languageToggle').onclick=()=>{setLanguage(language==='simple'?'advanced':'simple');try{localStorage.setItem('stockcheck-language',language)}catch{}}
const head=(title,subtitle)=>$('#heading').innerHTML=`<h1>${title}</h1><p>${subtitle}</p>`
const tabs=(items,active)=>`<div class="switches">${Object.entries(items).map(([key,label])=>`<button data-tab="${key}" aria-pressed="${key===active}">${label}</button>`).join('')}</div>`
const loadJSON=async name=>{
 const read=async u=>{let r=await fetch(u,{cache:'no-cache',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();return r.json()}
 let local=await read(name).catch(()=>null)
 if(location.hostname.endsWith('.github.io')){
 const org=location.hostname.split('.')[0],repo=location.pathname.split('/')[1]||''
 const source=repo&&!repo.includes('.')?repo:location.hostname
 let remote=await read('https://raw.githubusercontent.com/'+org+'/'+source+'/HEAD/'+name).catch(()=>null)
 if(remote?.updated_utc&&(!local?.updated_utc||remote.updated_utc>local.updated_utc))return remote
 }
 return local
}
const date=(v,day=false)=>v?new Date(v.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric',...(day?{day:'numeric'}:{})}):'No date'
let cache=window.snapshot||{series:{},events:[]},feed=window.seedNews||{articles:[]}
const series=id=>cache.series[id]||[]
const labels={UNRATE:'Unemployment',CPIAUCSL:'CPI',PCEPILFE:'Core PCE',FEDFUNDS:'Fed funds',GDPC1:'Real GDP',HOUST:'Housing starts',PAYEMS:'Payrolls'}
const units={UNRATE:'%',FEDFUNDS:'%',GDPC1:'B chained 2017 USD',PAYEMS:'K jobs',JTSJOL:'K openings',ICSA:'claims',HOUST:'K annual rate',HSN1F:'K annual rate',PERMIT:'K annual rate',RSAFS:'M USD',PCEC96:'B chained 2017 USD',AMTMNO:'M USD',DGS10:'%',DGS2:'%',T10Y2Y:'percentage points',MORTGAGE30US:'%'}
function chart(a,w=300,h=80){
 if(a.length<2)return ''
 let vs=a.map(x=>x[1]),lo=Math.min(...vs),hi=Math.max(...vs),xy=a.map(([d,v],i)=>[i*w/(a.length-1),h-4-(v-lo)/(hi-lo||1)*(h-8)]),line=xy.map(p=>p.join(',')).join(' ')
 return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" class="trend"><polygon points="0,${h} ${line} ${w},${h}" fill="#15976a12"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${w}" cy="${xy.at(-1)[1]}" r="3" fill="currentColor"/></svg>`
}
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3})
function annual(id,point){
 if(!['CPIAUCSL','CPILFESL','PCEPILFE','PCEPI'].includes(id)||!point)return ''
 const past=series(id).find(x=>x[0]===(Number(point[0].slice(0,4))-1)+point[0].slice(4))
 if(!past||!past[1])return ''
 const v=100*(point[1]/past[1]-1)
 return (v>0?'+':'')+v.toFixed(1)+'% '+T('vs. a year ago','YoY')
}
function snapshot(ids){
 const inflation=['CPIAUCSL','CPILFESL','PCEPI','PCEPILFE'];
 return '<div class="snap">'+ids.map(id=>{
  const a=series(id),o=a.at(-1),p=a.at(-2),label=({CPIAUCSL:'Inflation (CPI)',UNRATE:'Unemployment',PCEPILFE:'Core PCE',FEDFUNDS:'Fed funds'})[id]||labels[id]||id;
  if(!o)return `<a href="econ.html?id=${id}"><strong>${label}</strong><span class="caption">Open source ↗</span></a>`;
  const isPrice=inflation.includes(id),rate=units[id]==='%',yoy=annual(id,o);
  const vals=isPrice&&yoy?a.map(point=>{const yr=annual(id,point);return yr?[point[0],parseFloat(yr)]:null}).filter(Boolean):a;
  const value=isPrice&&yoy?yoy.split(' ')[0]:format(o[1])+(rate?'%':'');
  const d=p?o[1]-p[1]:null,note=isPrice&&yoy?'Year-over-year change':isPrice?'Price index level':d===null?'Rate':Math.abs(d)<.000001?'No change':(d>0?'+':'')+format(d)+(rate?' pp':' points')+' vs. prior';
  return `<a href="econ.html?id=${id}"><strong>${label}</strong><b>${value}</b><span>${date(o[0])}</span><div class="delta">${note}</div>${chart(vals.slice(-22),180,43)}</a>`
 }).join('')+'</div>'
}

function frontNews(){
 const label=feed.snapshot?'Saved BLS releases · December 2026':feed.updated_utc?'Feed checked '+date(feed.updated_utc,true)+(Date.now()-Date.parse(feed.updated_utc)>86400000?' · Older than 24 hours':''):'No feed update yet'
 return '<div class="caption">'+E(label)+'</div>'+articleList(feed.articles.slice(0,2))
}
function home(){
 const saved=get('saved',[]).filter(ticker),recent=get('recent',[]).filter(ticker)
 const quick=saved.length?saved:recent
 $('#heading').innerHTML=`<section class="hero"><div class="hero-copy"><h1>Streams <span>Into Wealth</span></h1><p>Market data, economic reports and company research.</p>
 ${searchBox('heroQ',T('Search Delta, jobs, inflation…','Search ticker, sector or CPI'))}
 <div class="row between homeActions">${guideButton}${quick.length?`<div class="row quicklinks"><span>${saved.length?'Saved':'Recent'}</span>${quick.slice(0,3).map(chip).join('')}<button id="library">View all →</button></div>`:''}</div></div></section>
 <div class="homegrid home-dashboard"><section class="panel live-panel"><div class="row between"><h2>${icon('markets')} Market snapshot</h2><button class="refresh" data-market-refresh aria-label="Refresh market data">↻ Refresh</button></div><div id="marketQuotes" class="market-quotes"></div><div id="yieldTiles"></div><div class="row between caption"><span>Quotes may be delayed · Treasury daily</span><a href="markets.html#market-data">Market data →</a></div></section>
 <section class="panel economy-preview"><div class="row between"><h2>${icon('econ')} ${T('Economy','Economic snapshot')}</h2><a href="econ.html">All indicators →</a></div><div id="snapshot"></div><a class="next-link" href="econ.html#calendar">${icon('econ')} Upcoming releases <span>→</span></a></section></div>
 <div class="driver-bar"><h2>${icon('more')} Explore</h2><a href="research.html">${icon('research')}<span>Company research</span></a><a href="markets.html#cycle-checklist">${icon('markets')}<span>Economic cycle</span></a><a href="markets.html">${icon('markets')}<span>11 sectors</span></a><a href="industry-web.html">${icon('industry-web')}<span>Industry web</span></a><a href="leaders.html">${icon('leaders')}<span>Policy & leaders</span></a></div>
 <section class="panel headline-preview"><div class="row between"><h2>${icon('news')} Latest headlines</h2><a href="news.html">World & policy →</a></div><div id="frontNews"></div></section>`

 wire('heroQ')
 if(saved.length||recent.length)$('#library').onclick=()=>modal('My research',[['Saved',saved],['Recently viewed',recent.filter(symbol=>!saved.includes(symbol))]].map(([title,items])=>items.length?'<h3>'+title+'</h3>'+items.map(i=>`<a class="item" href="${url(i)}"><b>${E(i)}</b>${E(nameOf(i))}<span>→</span></a>`).join(''):'').join(''))
 $('#snapshot').innerHTML=snapshot(['CPIAUCSL','UNRATE','PCEPILFE','FEDFUNDS']);$('#frontNews').innerHTML=frontNews();yieldTiles();marketWidget('marketQuotes',marketSymbols);wireMarketRefresh()
}
const company=s=>stock(s)||{symbol:s,name:'Unverified ticker',exchange:''}
const nameOf=s=>DATA.profiles[s]?.name||company(s).name
function topics(c){return policies[getSector(c)]||['Taxes','Government rules','Trade policy']}
function sources(c){
 const s=c.symbol,slug=s.toLowerCase().replace('.','-')
 return `<div class="links">${ext('https://stockanalysis.com/stocks/'+slug+'/financials/','Income statement')}${ext('https://stockanalysis.com/stocks/'+slug+'/financials/balance-sheet/','Balance sheet')}${ext('https://stockanalysis.com/stocks/'+slug+'/financials/cash-flow-statement/','Cash flow')}${companyLinks(c).map(x=>ext(x.url,x.name)).join('')}${s==='DAL'?ext('https://www.sec.gov/Archives/edgar/data/27904/000002790426000013/dal-20251231.htm','2025 annual report'):s==='GEV'?ext('https://www.gevernova.com/investors/annual-report','Annual report'):''}</div>`
}
const categories=['Strengths','Weaknesses','Opportunities','Threats']
function points(c,i){
 const lines=getSWOT(c)[i].map(p=>p[language])
 const sector=sectorPoints[getSector(c)]?.[language==='simple'?1:0]?.[i]
 if(!swotTemplates[getIndustry(c)]&&sector)lines.unshift(sector)
 let advantage=DATA.profiles[c.symbol]?.moat?.[0]?.[0]
 if(i===0&&advantage)lines.unshift(language==='simple'?plain(advantage):advantage)
 return [...new Set(lines.filter(Boolean))].slice(0,3)
}
const bullets=items=>'<ul>'+items.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul>'
function risks(c){return categories.map((k,i)=>`<article class="risk"><h2><span>${k[0]}</span>${k}</h2>${language==='simple'?`<p class="clue">${['What does the business do well?','Where does the business struggle?','What changes could help it grow?','What outside risks could hurt it?'][i]}</p>`:''}${bullets(points(c,i))}</article>`).join('')}
function policy(c){
 let sec=getSector(c)
 return `<h2>Policy questions</h2>${(policyBySector[sec]||[]).map(p=>'<p>'+E(p[language])+'</p>').join('')}<div class="links">${topics(c).map(s=>ext('https://www.congress.gov/search?q='+encodeURIComponent(s),s)).join('')}${ext('https://www.federalregister.gov/','Federal Register')}</div><a class="action" href="leaders.html?sector=${encodeURIComponent(sec)}">Explore related offices →</a>`
}
const rTabs={overview:'Overview',charts:'Charts',financials:'Financials',swot:'SWOT',industry:'Industry',news:'News'}
let rtab=()=>location.hash==='#compare'?'compare':Object.hasOwn(rTabs,location.hash.slice(1))?location.hash.slice(1):'overview'
function quoteCode(c){return (/^(NYSE|NASDAQ)$/.test(c.exchange)?c.exchange+':':'')+c.symbol.replace(/[.-]/g,'.')}
function widget(id,c,kind){
 let container=document.getElementById(id),sym=quoteCode(c),advanced=kind==='advanced-chart',fund=kind==='financials'
 const opt={width:'100%',height:'100%',locale:'en',...(advanced?{symbol:sym,autosize:true,interval:'D',timezone:'America/New_York',theme:'dark',style:'1',allow_symbol_change:false,hide_side_toolbar:false,calendar:false,support_host:'https://www.tradingview.com'}:fund?{symbol:sym,colorTheme:'dark',isTransparent:false,displayMode:'regular',largeChartUrl:''}:{symbols:[[c.symbol,sym+'|1D']],colorTheme:'dark',chartType:'area',dateRanges:['1d|1','1m|30','3m|60','12m|1D','60m|1W','all|1M'],lineColor:'#94fa89',isTransparent:true,autosize:true,hideDateRanges:false,hideMarketStatus:false,showSymbolLogo:true})}
 container.innerHTML=`<div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div><div class="tradingview-widget-copyright">${ext('https://www.tradingview.com/symbols/'+sym.replace(':','-')+'/',c.symbol+' on TradingView')}</div></div>`
 let script=document.createElement('script'),panel=container.firstChild
 const fail=()=>{if(panel.isConnected){panel.innerHTML=`<div class="fallback"><strong>${fund?'Financial data':'Chart'} unavailable for ${E(c.symbol)}</strong><p>Check the symbol or open the provider directly.</p><div class="row"><button>Retry</button>${ext('https://www.tradingview.com/chart/?symbol='+encodeURIComponent(sym),'TradingView')}${ext('https://stockanalysis.com/stocks/'+c.symbol.toLowerCase()+'/financials/','Financials')}</div></div>`;$('button',panel).onclick=()=>widget(id,c,kind)}}
 script.src='https://s3.tradingview.com/external-embedding/embed-widget-'+kind+'.js';script.async=true;script.textContent=JSON.stringify(opt);script.onerror=fail;panel.append(script)
 setTimeout(()=>{if(!panel.querySelector('iframe,.fallback'))fail()},11000)
}
function chartPanel(c,advanced=false,fund=false){return `<article class="panel price"><div class="row between"><h2>${fund?'Financial results':advanced?'Technical chart':'Price history'}</h2><div class="row">${fund?'':advanced?'<a href="#overview">Simple chart</a>':'<a href="#charts">Indicators →</a>'}<button id="expand">Full screen ⤢</button></div></div><div id="quote" class="widget ${advanced||fund?'tall':''}"></div><div class="row between"><small>TradingView · Quotes may be delayed</small>${ext('https://www.tradingview.com/chart/?symbol='+encodeURIComponent(quoteCode(c)),'Open chart')}</div></article>`}
function notes(s){return `<details><summary>My research notes</summary><p>Saved in this browser. Keep sensitive details out.</p><textarea data-note="${s}" aria-label="Notes for ${s}" placeholder="What evidence would change my view?">${E(get('note.'+s,''))}</textarea></details>`}
document.addEventListener('input',e=>{let s=e.target.dataset.note;if(s)put('note.'+s,e.target.value)})
function research(){
 const s=symbol,c=company(s),sec=getSector(c),tab=rtab(),comparing=tab==='compare',saved=get('saved',[]),yes=saved.includes(s)
 $('#heading').innerHTML=`<div class="research-search">${searchBox('researchQ','Find a company or ticker')}</div><div class="row between"><div><div class="kicker">${s} &nbsp; / &nbsp; ${E(c.exchange||'Verify listing')}</div><h1>${E(nameOf(s))}</h1><div class="caption">${E([sec,getIndustry(c)].filter(Boolean).join(' · ')||'Confirm this symbol and exchange with the provider.')}</div></div><div class="row"><button id="save" aria-pressed="${yes}">${icon('save')}${yes?'Saved':'Save'}</button><a class="action" id="toggleCompare" href="${comparing?'#swot':'#compare'}">${comparing?'Done comparing':'Compare'}</a></div></div>${tabs({...rTabs,swot:T('Pros & risks','SWOT')},comparing?'swot':tab)}`
 wire('researchQ',v=>location.href=url(v),false)
 $('#save').onclick=()=>{
 const list=get('saved',[]),on=!list.includes(s)
 if(put('saved',on?[s,...list]:list.filter(x=>x!==s))){updateSaved();$('#save').setAttribute('aria-pressed',on);$('#save').innerHTML=icon('save')+(on?'Saved':'Save')}
 }
 $('#analyst').hidden=tab!=='financials'
 window.siwAnalystTargetsRender(c)
 if(comparing){$('#research').innerHTML='<div id="compare"></div>';compare();return}
 let html='',kind=''
 if(tab==='overview'){
 kind='symbol-overview'
 html=`<div class="cols overview">${chartPanel(c)}<article class="panel introProfile"><div class="kicker">${DATA.profiles[s]?'Company profile':'Directory overview'}</div><h2>${T('What it does','Business model')}</h2><p>${E(describeProfile(c))}</p><details class="stage"><summary>${T('Growth stage','Lifecycle')}</summary><p>${E(stageFor(c))}</p></details><a href="#industry">Business connections →</a></article></div><div class="cols"><details><summary>Business segments</summary>${segmentsFor(c)}</details><details><summary>Competitive advantages</summary>${moatFor(c)}</details></div>`
 }else if(tab==='charts'){kind='advanced-chart';html=chartPanel(c,true)}
 else if(tab==='financials'){kind='financials';html=chartPanel(c,false,true)+`<article class="panel"><h2>Statements & filings</h2><p>Compare revenue, margins, earnings, cash flow and debt over matching reporting periods.</p>${sources(c)}</article>`}
 else if(tab==='swot')html=`<div class="swotIntro"><h2>What could help or hurt ${s}?</h2><p class="caption">SWOT stands for strengths, weaknesses, opportunities and threats. These ideas include industry assumptions. Check them in the company’s reports.</p></div><div class="cols swot">${risks(c)}</div>`
 else if(tab==='industry')html=`<div class="cols"><article class="panel"><h2>${E(getIndustry(c)||'Industry')}</h2><p>${E(getSectorDef(sec)?.[language]||'Check the sector in company filings.')}</p><div class="row"><a class="action" href="industry-web.html?symbol=${s}">Open ${s} network →</a><a href="markets.html?sector=${encodeURIComponent(sec)}">View sector</a></div><details><summary>Also in this sector</summary><div class="row">${DATA.stocks.filter(x=>getSector(x)===sec&&sec&&x.symbol!==s).map(x=>chip(x.symbol)).join('')}</div></details></article><article class="panel">${policy(c)}</article></div>`
 else html=`<article class="panel"><div class="row between"><h2>${s} headlines</h2>${ext('https://finance.yahoo.com/quote/'+s+'/news/','More company news')}</div><div id="coNews"></div></article>`
 $('#research').innerHTML=html+notes(s)+(!['overview','swot'].includes(tab)?'':'<details><summary>Filings & research sources</summary>'+sources(c)+'</details>')
 if(kind){widget('quote',c,kind);$('#expand').onclick=()=>{modal(s+' · '+(tab==='financials'?'Financials':'Price chart'),'<div class="widget" id="big"></div>');widget('big',c,kind);pop.onclose=()=>{pop.innerHTML=''}}}
 companyNews()
}
function companyNews(){
 if(!$('#coNews'))return
 let key=nameOf(symbol).split(' ')[0].toLowerCase()
 $('#coNews').innerHTML=articleList(feed.articles.filter(a=>(key.length>2&&a.title.toLowerCase().split(/\W+/).includes(key))||a.title.split(/\s+|[,():]/).includes(symbol)).slice(0,10))
}
const storedPeers=get('compare',[])
let picks=[...new Set([symbol,...(params.has('with')?params.get('with').toUpperCase().split(','):storedPeers.includes(symbol)?storedPeers:[]).filter(ticker)])].slice(0,3)
function worksheet(){
 const metrics=[['period','Period'],['revenue','Sales ($M)'],['margin','Net margin (%)'],['flow','Free cash flow ($M)'],['debt','Debt ($M)']]
 return `<details class="panel ledger"><summary>Compare financial figures</summary><p>Enter your own figures from the linked statements. Use the same currency and reporting period for each column. Entries stay on this device.</p><div class="ledgerTable" style="--n:${picks.length}"><strong>Company</strong>${picks.map(s=>`<a href="${url(s)}#financials" target="_blank" rel="noopener">${s} ↗</a>`).join('')}${metrics.map(([id,title])=>`<span>${title}</span>`+picks.map(s=>`<input aria-label="${s} ${title}" data-figure="${s}.${id}" value="${E(get('figure.'+s+'.'+id,''))}" type="text" maxlength="30" placeholder="—">`).join('')).join('')}</div></details>`
}
document.addEventListener('input',e=>{let k=e.target.dataset.figure;if(k)put('figure.'+k,e.target.value)})

let focus=0
function compare(){
 
 const base=company(picks[0]),industry=getIndustry(base)
 const bookmarked=get('saved',[])
 const candidates=DATA.stocks.filter(c=>!picks.includes(c.symbol))
 const rank=c=>(industry&&getIndustry(c)===industry?20:getSector(base)&&getSector(c)===getSector(base)?10:0)+(DATA.profiles[c.symbol]?2:0)+(bookmarked.includes(c.symbol)?1:0)
 const suggestions=candidates.sort((a,b)=>rank(b)-rank(a)).slice(0,3).map(c=>c.symbol)
 const extra=picks.length>1
 const chips=picks.map(s=>`<div class="pick"><a href="${url(s)}" title="${E(nameOf(s))}">${s}</a>${extra&&s!==symbol?`<button data-del="${s}" aria-label="Remove ${s}">×</button>`:''}</div>`).join('')
 $('#compare').innerHTML=`<h2>${extra?'Compare companies':'Compare '+symbol+' with another company'}</h2><div class="row chosenStocks">${extra?chips:''}${picks.length<3?searchBox('addQ','Company name'):''}</div>
 ${!extra?`<div class="suggested"><p>Choose a company or search by name.</p>${suggestions.map(s=>`<button class="item" data-add="${s}"><b>${s}</b>${E(nameOf(s))}<span>+</span></button>`).join('')}</div>`:''}
 <div class="switches compareTabs">${categories.map((k,i)=>`<button data-focus="${i}" aria-pressed="${i===focus}">${k}</button>`).join('')}</div>
 <div id="findings"></div>
 <p class="caption">These are research prompts based on company and industry profiles. Verify them in the filings.</p>
 ${worksheet()}
 <details class="panel"><summary>Research notes & sources</summary>${picks.map(s=>`<h3>${s}</h3>${notes(s)}<details><summary>Sources</summary>${sources(company(s))}</details>`).join('')}</details>`
 if(!extra){
 $('#compare .compareTabs').remove()
 $('#findings').remove()
 $('#compare>.caption').remove()
 $$('#compare>details').forEach(d=>d.remove())
 }
 function findings(){
 const groups=picks.map(s=>points(company(s),focus))
 const common=extra?groups[0].filter(item=>groups.every(g=>g.includes(item))):[]
 const different=groups.map(g=>g.filter(v=>!common.includes(v)))
 $('#findings').innerHTML=`${common.length?`<article class="panel shared"><h2>Shared ${categories[focus].toLowerCase()}</h2>${bullets(common)}</article>`:''}
 <div class="comparison" style="--n:${picks.length}">${picks.map((s,i)=>`<article class="panel"><div class="row between"><a class="ticker" href="${url(s)}#swot">${s} ↗</a><a href="${url(s)}#financials">Financials →</a></div><strong>${E(nameOf(s))}</strong><div class="caption">${E(getIndustry(company(s))||'Confirm industry')}</div>${different[i].length?bullets(different[i]):''}</article>`).join('')}</div>`
 }
 const redraw=()=>{put('compare',picks);history.replaceState(null,'','?symbol='+picks[0]+'&with='+picks.slice(1).join(',')+'#compare');compare()}
 function add(s){if(picks.includes(s))return notice('Already selected.');if(picks.length>=3)return;picks.push(s);redraw()}
 if(picks.length<3)wire('addQ',add,false)
 $$('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add))
 $$('[data-del]').forEach(b=>b.onclick=()=>{picks=picks.filter(s=>s!==b.dataset.del);redraw()})
 $$('[data-focus]').forEach((b,i)=>b.onclick=()=>{focus=i;$$('[data-focus]').forEach(t=>t.setAttribute('aria-pressed',t===b));findings()})
 if(extra)findings()
}

let econID=DATA.econ.some(o=>o.id===params.get('id'))?params.get('id'):'CPIAUCSL',eq='',range=24
function economy(){
 head('Economy','Choose an indicator to see its history and release dates.');$('#heading').insertAdjacentHTML('beforeend','<div class="row between feedbar"><span class="caption" id="economicStatus">Observation dates are shown with each reading.</span><button class="refresh" data-market-refresh>↻ Refresh</button></div>');wireMarketRefresh();economicStatus()
 let active=['calendar','rankings'].includes(location.hash.slice(1))?location.hash.slice(1):'indicators'
 $('#economy').innerHTML=tabs({indicators:'Indicators',calendar:'Release calendar',rankings:'Impact guide'},active)+'<div id="econBody"></div>'
 $('#resources').hidden=active==='indicators'
 $('#resources>section').hidden=active!=='calendar';$('#economic-impact-rankings').hidden=active!=='rankings'
 if(active==='calendar'){
 let today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
 let events=cache.events.filter(x=>x.date>=today).slice(0,10)
 $('#releaseCards').innerHTML=events.length?events.map(x=>`<div class="item"><b>${E(x.date)}</b>${E(x.name)}<span>${E(x.time)} ET</span></div>`).join(''):'<p>Open an official calendar above for upcoming dates.</p>'
 return
 }
 if(active!=='indicators')return
 $('#econBody').innerHTML=`<div class="mobile-indicator"><label for="quickIndicator">Choose indicator</label><select id="quickIndicator">${econCats.filter(c=>c!=='All').map(c=>`<optgroup label="${E(econCatNames[c][language])}">${DATA.econ.filter(x=>x.category===c).map(x=>`<option value="${E(x.id)}">${E(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></div><div class="ecoLayout"><article class="panel" id="plot"></article><section class="panel"><div class="row between"><h2>Browse indicators</h2><a href="markets.html#cycle-checklist">Cycle tool →</a></div><input id="eq" type="search" placeholder="Search CPI, jobs, housing…" aria-label="Search indicators" value="${E(eq)}"><div class="row" id="filters">${econCats.map(k=>`<button data-cat="${k}">${econCatNames[k][language]}</button>`).join('')}</div><div id="rowsE"></div></section></div>`
 $('#quickIndicator').value=econID;$('#quickIndicator').onchange=e=>{econID=e.target.value;history.replaceState(null,'','?id='+econID);plot();econRows()};$('#eq').oninput=e=>{eq=e.target.value;econRows()};$$('[data-cat]').forEach(b=>b.onclick=()=>{econFilter=b.dataset.cat;econRows()});econRows();plot()
}
function econRows(){
 if($('#quickIndicator'))$('#quickIndicator').value=econID;
 $$('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===econFilter))
 $('#rowsE').innerHTML=DATA.econ.filter(x=>(econFilter==='All'||x.category===econFilter)&&((x.name+' '+x.id+' '+x.simple).toLowerCase().includes(eq.toLowerCase())||lookups.some(([match,,dest])=>dest==='econ.html?id='+x.id&&match.test(eq.toLowerCase())))).map(x=>{
 let o=series(x.id).at(-1)
 return `<button class="item" aria-pressed="${x.id===econID}" data-eid="${x.id}"><b>${E(x.name)}</b><span>${o?format(o[1])+'<br>'+date(o[0]):'Source ↗'}</span></button>`
 }).join('')||'<p>No matches in this category.</p>'
 $$('[data-eid]').forEach(b=>b.onclick=()=>{econID=b.dataset.eid;history.replaceState(null,'','?id='+econID);plot();econRows();if(innerWidth<=950)$('#plot').scrollIntoView()})
}
function axisValues(a){if(!a.length)return [];const lo=Math.min(...a.map(x=>x[1])),hi=Math.max(...a.map(x=>x[1]));if(lo===hi)return [format(lo)];return [hi,lo+(hi-lo)*.75,lo+(hi-lo)*.5,lo+(hi-lo)*.25,lo].map(v=>new Intl.NumberFormat("en-US",{notation:Math.abs(v)>10000?"compact":"standard",maximumFractionDigits:2}).format(v));}
function plot(){
 const o=DATA.econ.find(x=>x.id===econID),a=series(o.id).slice(-range),v=a.at(-1),u=units[o.id]||'index',daily=['DGS10','DGS2','T10Y2Y','ICSA'].includes(o.id)
 $('#plot').innerHTML=`<div class="kicker">${E(o.category)} &nbsp;/&nbsp; ${E(o.id.replace('SIW_',''))}</div><h2>${E(o.name)}</h2>
 ${v?`<div id="point"></div><div class="chartAxis"><div class="axisTicks" aria-hidden="true">${axisValues(a).map(v=>`<span>${E(v)}</span>`).join('')}</div><div class="plotArea">${chart(a,490,146)}</div></div><div class="row between caption plotDates"><span>${date(a[0][0],daily)}</span>${date(v[0],daily)}</div>
 <input id="scrub" type="range" aria-label="Inspect observation" min="0" max="${a.length-1}" value="${a.length-1}"><div class="row">${[12,24,1000].map(n=>`<button data-range="${n}" aria-pressed="${n===range}">${n===1000?'All':n+' points'}</button>`).join('')}</div>
 <p class="caption">Historical observations via ${E(cache.series_source?.[o.id]||'FRED')} · ${cache.checked?.[o.id]?'Retrieved '+E(cache.checked[o.id].slice(0,10)):'Saved snapshot'} · Verify the latest release below.</p>`:'<p>Current readings and history are available from the publisher.</p>'}
 <p>${E(o[language])}</p>${ext(o.url||'https://fred.stlouisfed.org/series/'+o.id,'Original series & current value')}
 ${v?`<details><summary>View observation table</summary>${a.slice().reverse().map(([d,n])=>`<div class="row between">${d}<b>${format(n)}</b></div>`).join('')}</details>`:''}`
 if(!v)return
 let show=i=>{let [d,n]=a[i],prev=a[i-1]?.[1],change=prev==null?'':(n>prev?'+':'')+format(n-prev)+(u==='%'?' pp':'')+' from prior reading'
 $('#point').innerHTML=`<div class="ticker">${format(n)} <small>${u}</small></div><div>${date(d,daily)} ${change?'· '+change:''}</div><strong class="delta">${annual(o.id,a[i])}</strong>`
 $('#scrub').value=i;$('#scrub').setAttribute('aria-valuetext',d+' '+n+' '+u);$('.plotArea').style.setProperty('--pos',(100*i/Math.max(1,a.length-1))+'%')}
 show(a.length-1);$('#scrub').oninput=e=>show(+e.target.value)
 $('.plotArea').onpointermove=e=>{let r=e.currentTarget.getBoundingClientRect();show(Math.max(0,Math.min(a.length-1,Math.round((e.clientX-r.left)/r.width*(a.length-1)))))}
 $$('[data-range]').forEach(b=>b.onclick=()=>{range=+b.dataset.range;plot()})
}
let newsQuery=params.get('q')||'',source='',topic='All',limit=6,updateHeadlines=()=>{}
function articleList(a){return a.length?a.map(x=>`<a class="story" href="${E(x.url)}" target="_blank" rel="noopener noreferrer"><span>${E(x.source)} · ${E(new Date(x.published_utc).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}))} ET</span><b>${E(x.title)} ↗</b></a>`).join(''):`<p>No matching headlines in the saved feed. Check the publishers directly.</p><div class="links">${ext('https://www.reuters.com/markets/','Reuters')}${ext('https://finviz.com/news.ashx','Finviz')}${ext('https://www.federalreserve.gov/newsevents/pressreleases.htm','Fed releases')}</div>`}
function news(){
 head('World & policy',feed.updated_utc?'Last headline update '+E(new Date(feed.updated_utc).toLocaleString())+(Date.now()-Date.parse(feed.updated_utc)>86400000?' · Older than 24 hours':''):feed.snapshot?'Saved BLS releases · December 2026. Publisher links open the latest release.':'No saved update yet. Publisher links are available below.')
 $('#heading').insertAdjacentHTML('beforeend',worldTabs('news')+'<div class="row between"><span class="caption">Filter by topic, including geopolitics.</span><button class="refresh" data-market-refresh>↻ Refresh</button></div>');wireMarketRefresh()
 $('#news').innerHTML=`<article class="panel"><div class="row"><input type="search" placeholder="${T('Search headlines','Filter by keyword')}" aria-label="Search headlines" id="nq" value="${E(newsQuery)}"><select id="nt" aria-label="News topic">${['All','Markets','Economy','Fed / Rates','Companies','Sectors','Geopolitics','Other'].map(k=>`<option value="${k}">${k==='All'?'All topics':k}</option>`).join('')}</select><select id="ns" aria-label="Publisher"><option value="">All sources</option>${[...new Set(feed.articles.map(x=>x.source))].map(s=>`<option>${E(s)}</option>`).join('')}</select></div>
<div id="stories"></div><button id="next">More headlines</button></article>`
 function update(){
 let a=feed.articles.filter(x=>(!source||source===x.source)&&(topic==='All'||topic===x.topic||(topic==='Geopolitics'&&x.topic==='World')||topic==='Sectors'&&/energy|oil|bank|semiconductor|tech|retail|health|industr|manufactur|chip|utility|utilities|housing|real estate/i.test(x.title))&&x.title.toLowerCase().includes(newsQuery.toLowerCase()))
 $$('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.topic===topic));$('#stories').innerHTML=articleList(a.slice(0,limit));$('#next').hidden=limit>=a.length
 }
 $('#nt').value=topic;$('#nt').onchange=e=>{topic=e.target.value;limit=6;update()};$('#ns').value=source;$('#nq').oninput=e=>{newsQuery=e.target.value;limit=6;update()};$('#ns').onchange=e=>{source=e.target.value;limit=6;update()};$$('[data-topic]').forEach(b=>b.onclick=()=>{topic=b.dataset.topic;limit=6;update()});$('#next').onclick=()=>{limit+=6;update()};updateHeadlines=update;update()
}
let selected=getSectorDef(params.get('sector'))?.key||getSectorDef(get('sector',''))?.key||sectorSelected
sectorSelected=selected
function refreshSector(jump=false){
 renderMarkets();put('sector',sectorSelected)
 let group=DATA.stocks.filter(x=>getSector(x)===sectorSelected)
 $('#sectorDetail').insertAdjacentHTML('beforeend',`<details><summary>Explore ${group.length} companies</summary><div class="row">${group.map(x=>chip(x.symbol)).join('')}</div></details><div class="links"><a href="leaders.html?sector=${encodeURIComponent(sectorSelected)}">Policy exposure →</a><a href="news.html">Market news →</a></div>`)
 if(jump){history.replaceState(null,'','?sector='+encodeURIComponent(sectorSelected)+'#sector-overview');if(innerWidth<=950)$('#sectorDetail').scrollIntoView()}
}
function stageMark(d,key){return d.sectors.includes(key)?'●':d.sectors.some(s=>s.startsWith(key+' ('))?'○':'·'}
function markets(){
 if(location.hash==='#industry-web'){location.replace('industry-web.html?symbol='+symbol);return}
 head('Markets & sectors',T('Explore business groups or test how economic conditions could affect them.','Explore sector exposures and model the business cycle.'))
 const keys={'sector-overview':'11 sectors','cycle-checklist':'Cycle checklist','cycle-sectors':'Stage guide'}
 let active=location.hash==='#matrix'?'matrix':(Object.hasOwn(keys,location.hash.slice(1))||location.hash==='#market-data')?location.hash.slice(1):'sector-overview'
 $('#tools').innerHTML=tabs({...keys,'industry-web':'Industry web','market-data':'Market data'},active==='matrix'?'cycle-sectors':active)+(active==='cycle-sectors'?'<a class="matrixlink" href="#matrix">Compare all stages →</a>':active==='matrix'?'<a class="matrixlink" href="#cycle-sectors">← Back to stage guide</a>':'')
 $('#cycle-checklist').hidden=active!=='cycle-checklist';$('#cycle-sectors').hidden=active!=='cycle-sectors'
 let panel=$('#sector-overview');panel.hidden=!['sector-overview','matrix','market-data'].includes(active)
 if(active==='market-data'){panel.innerHTML=marketPage();marketWidget('sectorQuotes',sectorSymbols);wireMarketRefresh()}
 if(active==='sector-overview'){panel.innerHTML=`<div class="sectors"><div id="sectorButtons" class="sector-grid"></div><article id="sectorDetail" class="panel sector-detail"></article></div>`;refreshSector()}
 if(active==='matrix'){
 panel.innerHTML=`<article class="panel"><h2>Sectors by economic stage</h2><p>● Highlighted sector &nbsp; ○ Conditional or on watch &nbsp; · Unrated. Select a stage for the reasoning.</p><div class="matrix">${['Stage',...window.stageData.map((x,i)=>`<a title="${E(x.name)}" href="?stage=${i}#cycle-sectors">${i+1}</a>`),...allSectors.flatMap(x=>[`<a href="?sector=${encodeURIComponent(x.key)}">${x.key}</a>`,...window.stageData.map((d,i)=>`<a aria-label="${E(x.key+' '+d.name+' '+(({'●':'highlighted','○':'conditional or on watch','·':'unrated'})[stageMark(d,x.key)]))}" href="?stage=${i}#cycle-sectors">${stageMark(d,x.key)}</a>`)])].join('')}</div><div class="links">${window.stageData.map((x,i)=>`<a href="?stage=${i}#cycle-sectors">${i+1}. ${E(x.name)}</a>`).join('')}</div></article>`
 }
}
const authorities={'Information Technology':'Trade','Health Care':'Health','Financials':'Federal Reserve','Energy':'Energy','Real Estate':'Federal Reserve','Utilities':'Energy','Industrials':'Trade','Communication Services':'Federal','Consumer Discretionary':'Trade','Consumer Staples':'Trade','Materials':'Trade'}
function trimLeaders(list){
 const cards=$$('.leader-card',list)
 const batch=innerWidth<=760?4:6;if(cards.length<=batch)return
 let count=batch,b=document.createElement('button')
 function draw(){cards.forEach((el,i)=>el.hidden=i>=count);b.textContent='Show more ('+(cards.length-count)+' remaining)';b.hidden=count>=cards.length}
 b.onclick=()=>{count+=batch;draw()};list.append(b);draw()
}
function leaders(){
 const releases=location.hash==='#policyReleases';
 head(releases?'Government releases':'Policy & leaders',releases?'Track current rules, proposals and official government announcements.':'Explore government decisions, people and offices. Confirm current roles at the official source.');
 $('#heading').insertAdjacentHTML('beforeend',worldTabs(releases?'policy':'leaders'));
 $('#leaderWorkspace').hidden=releases;$('#policyReleases').hidden=!releases;
 if(releases){policyReleases();return;}
 $('#policy').innerHTML=`<article class="panel policy-sector-filter"><label for="focusSector">Policy by sector</label><select aria-label="Industry policy" id="focusSector"><option value="">All sectors</option>${allSectors.map(x=>`<option>${x.key}</option>`).join('')}</select><div id="subjects"></div></article>`
 const f=$('#focusSector')
 f.onchange=()=>{let v=f.value;$('#subjects').innerHTML=v?`<p>${E(getSectorDef(v)[language])}</p><div class="links">${(policies[v]||['Trade','Taxes']).map(k=>ext('https://www.congress.gov/search?q='+encodeURIComponent(k),k)).join('')}<a href="markets.html?sector=${encodeURIComponent(v)}">Sector detail →</a><a href="industry-web.html?symbol=${DATA.stocks.find(x=>getSector(x)===v)?.symbol||'GS'}&view=government">Related agencies →</a></div>`:''
 $('[data-siw-leader-view="featured"]').click();$('#leaderQuery').value=authorities[v]||'';leaderFilter='All';renderLeaders();if(!$('.leader-card')){$('#leaderQuery').value='';renderLeaders()}}
 if(getSectorDef(params.get('sector'))){f.value=params.get('sector');f.onchange()}else renderLeaders()
 $('#leaderQuery').oninput=renderLeaders;$('#leaderSearchButton').onclick=renderLeaders
}
function map(){
 function sync(){
 const current=window.mapSymbol||symbol
 navigation()
 $('#heading').innerHTML=`<div class="row between"><h1>Industry web</h1><a href="${url(current)}">Research ${E(current)} →</a></div><nav class="secondary-nav map-nav"><a href="markets.html">← Markets</a><a aria-current="page" href="industry-web.html?symbol=${E(current)}">Industry web</a></nav>`
 }
 window.addEventListener('mapchange',sync);sync()
 window.addEventListener('reveal-node',e=>{
 modal(e.detail.title,e.detail.body)
 pop.querySelectorAll('[data-peer]').forEach(b=>b.onclick=()=>{pop.close();window.mapExplore(b.dataset.peer)})
 pop.onclose=()=>{pop.onclose=null;pop.innerHTML=''}
 })
}
// Market information is sourced through public provider widgets, not journal storage.
const marketSymbols=[['S&P 500 ETF','AMEX:SPY'],['Nasdaq-100 ETF','NASDAQ:QQQ'],['Dow ETF','AMEX:DIA'],['VIX','CBOE:VIX']];
const sectorSymbols=allSectors.map(x=>[x.key,'AMEX:'+x.etf]);
const marketLinks=[
 ['Sector heatmap','https://www.tradingview.com/heatmap/stock/'],
 ['Sector performance','https://finviz.com/groups.ashx'],
 ['Volatility (VIX)','https://www.cboe.com/tradable_products/vix/'],
 ['Rate expectations','https://www.cmegroup.com/markets/interest-rates/cme-fedwatch-tool.html'],
 ['Treasury yields','https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve'],
 ['Options volume & statistics','https://www.cboe.com/us/options/market_statistics/'],
 ['Market breadth (advances/declines)','https://finviz.com/'],
 ['Stream Moves journal','https://streamsintowealth.github.io/streammoves/']
];
function marketWidget(id,items){
 const root=document.getElementById(id);if(!root)return;
 root.innerHTML='';
 const box=document.createElement('div');box.className='tradingview-widget-container siw-market-widget';
 const inner=document.createElement('div');inner.className='tradingview-widget-container__widget';
 const credit=document.createElement('div');credit.className='tradingview-widget-copyright';
 credit.innerHTML=ext('https://www.tradingview.com/markets/','Market quotes by TradingView');
 box.append(inner,credit);root.append(box);
 let script=document.createElement('script');script.src='https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js';
 script.async=true;script.textContent=JSON.stringify({width:'100%',height:id==='sectorQuotes'?490:226,symbolsGroups:[{name:id==='sectorQuotes'?'Sector ETFs':'Market',symbols:items.map(([displayName,name])=>({name,displayName}))}],showSymbolLogo:true,isTransparent:true,colorTheme:'dark',locale:'en'});
 let fallback=()=>{if(!root.contains(box))return;root.innerHTML='<div class="quote-fallback">'+items.map(([label,symbol])=>`<a target="_blank" rel="noopener noreferrer" href="https://www.tradingview.com/symbols/${E(symbol.replace(':','-'))}/"><span>${E(symbol.split(':')[1])}</span><small>${E(label)}</small><b>View ↗</b></a>`).join('')+'</div><p class="caption">Quote widget unavailable. Open the source for current readings.</p>'};
 script.onerror=fallback;box.append(script);setTimeout(()=>{if(!inner.querySelector('iframe')&&!box.querySelector('iframe'))fallback()},10000);
}
function economicStatus(){let el=$('#economicStatus');if(el)el.textContent=cache.updated_utc?'Feed checked '+date(cache.updated_utc,true)+' · Observation dates below.':'Saved readings · Check original sources for latest.';}
function yieldTiles(){
 const el=$('#yieldTiles');if(!el)return;
 el.innerHTML='<div class="yield-grid">'+[['DGS10','10Y Treasury'],['DGS2','2Y Treasury']].map(([id,label])=>{
  let point=series(id).at(-1),previous=series(id).at(-2),change=point&&previous?(point[1]-previous[1]):null;
  return `<a href="econ.html?id=${id}"><span>${label}</span><b>${point?format(point[1])+'%':'—'}</b><small>${point?date(point[0],true):'Open source ↗'}${change===null?'':' · '+(change>0?'+':'')+Math.round(change*100)+' bps'}</small></a>`
 }).join('')+'</div>'
}
function marketPage(){
 return `<div class="cols market-data-grid"><section class="panel"><div class="row between"><h2>${icon('markets')} 11 sector ETF quotes</h2><button class="refresh" data-market-refresh>↻ Refresh</button></div><p class="caption">ETF proxies for sector performance; not the sector index itself. Quotes may be delayed.</p><div id="sectorQuotes"></div></section><section class="panel"><h2>Market resources</h2><p>Open the original provider for current readings and methodology.</p><div class="resource-grid">${marketLinks.map(([title,href])=>ext(href,title)).join('')}</div><details><summary>How to read market signals</summary><p>Market breadth describes participation across stocks. VIX measures expected S&P 500 volatility, not its direction. Treasury yields affect borrowing costs. Sector ETFs may diverge from their benchmarks.</p><a href="econ.html">Economic indicators →</a></details></section></div>`
}
function wireMarketRefresh(){
 $$('[data-market-refresh]').forEach(b=>b.onclick=()=>{if($('#marketQuotes'))marketWidget('marketQuotes',marketSymbols);if($('#sectorQuotes'))marketWidget('sectorQuotes',sectorSymbols);refreshPublicData(true);notice('Requested fresh data from providers')})
}
function worldTabs(active){
 return `<nav class="secondary-nav" aria-label="World and policy"><a href="news.html" ${active==='news'?'aria-current="page"':''}>Headlines</a><a href="leaders.html" ${active==='leaders'?'aria-current="page"':''}>Policy & leaders</a><a href="leaders.html#policyReleases" ${active==='policy'?'aria-current="page"':''}>Government releases</a></nav>`
}
let policyFeed={items:[]},lastRefresh=0,refreshing=false;
function policyReleases(){
 let el=$('#policyReleases');if(!el)return;
 const items=policyFeed.items||[];
 const checked=policyFeed.updated_utc?'Checked '+date(policyFeed.updated_utc,true):'Not refreshed yet';
 el.innerHTML=`<div class="row between"><h2>${icon('leaders')} Government releases</h2><button class="refresh" data-market-refresh>↻ Refresh</button></div><p class="caption">Federal Register · ${E(checked)} · Rules, proposals and notices</p><div>${items.length?items.slice(0,3).map(policyItem).join(''):'<p>Open the official register for current releases. The scheduled feed will appear after a successful refresh.</p>'}</div>${items.length>3?`<details><summary>More recent releases</summary>${items.slice(3,15).map(policyItem).join('')}</details>`:''}<div class="resource-grid policy-links">${[['Federal Register','https://www.federalregister.gov/'],['Congress bills & laws','https://www.congress.gov/'],['White House actions','https://www.whitehouse.gov/presidential-actions/'],['Fed releases','https://www.federalreserve.gov/newsevents/pressreleases.htm'],['SEC filings','https://www.sec.gov/edgar/search/'],['U.S. trade policy','https://ustr.gov/']].map(([label,href])=>ext(href,label)).join('')}</div>`;
 wireMarketRefresh()
}
function policyItem(x){
 if(!x||typeof x.url!=='string'||!/^https:\/\/www\.federalregister\.gov\//.test(x.url))return '';
 return `<a class="story" href="${E(x.url)}" target="_blank" rel="noopener noreferrer"><span>${E(x.date)} · ${E(x.type)} · ${E(x.agency||'Federal Register')}</span><b>${E(x.title)} ↗</b></a>`
}
async function refreshPublicData(force=false){
 if(refreshing)return;
 if(!force&&Date.now()-lastRefresh<60000)return;
 refreshing=true;lastRefresh=Date.now();
 try{
 const jobs=[];
 if(page==='markets'&&window.siwAutoReceive){jobs.push(loadJSON('economy.json').then(d=>window.siwAutoReceive(d)).catch(()=>window.siwAutoReceive(null)))}
 if(['index','econ'].includes(page))jobs.push(loadJSON('economy.json').then(d=>{
  if(!d?.series)return;
  if(d.updated_utc&&cache.updated_utc&&d.updated_utc<cache.updated_utc)return;
  const changed=JSON.stringify(d)!==JSON.stringify(cache);cache=d;economicStatus();
  if(page==='index'&&$('#snapshot')){$('#snapshot').innerHTML=snapshot(['CPIAUCSL','UNRATE','PCEPILFE','FEDFUNDS']);yieldTiles()}
  else if(page==='econ'&&changed){if($('#plot')){econRows();if(document.activeElement?.id==='scrub')$('#scrub').addEventListener('blur',plot,{once:true});else plot()}else if(location.hash==='#calendar')economy()}
 }));
 if(['index','news','research'].includes(page))jobs.push(loadJSON('news-feed.json').then(d=>{
  if(!Array.isArray(d?.articles)||(d.updated_utc&&feed.updated_utc&&d.updated_utc<feed.updated_utc)||JSON.stringify(d)===JSON.stringify(feed))return;
  feed={...d,articles:d.articles.filter(x=>/^https:\/\//.test(x.url)&&x.title&&x.published_utc)};
  if(page==='index'&&$('#frontNews'))$('#frontNews').innerHTML=frontNews();
  if(page==='news'){if(['nq','nt','ns'].includes(document.activeElement?.id))updateHeadlines();else news();}
  if(page==='research')companyNews()
 }));
 if(page==='leaders'){policyReleases();jobs.push(loadJSON('policy-feed.json').then(d=>{if(Array.isArray(d?.items)){policyFeed=d;policyReleases()}}))}
 await Promise.allSettled(jobs)
 }finally{refreshing=false}
}

function activate(){
 if(page==='research')record(symbol)
 if(page==='industry-web')map()
 pageRender=({index:home,research,econ:economy,markets,leaders,news})[page]||(()=>{})
 setLanguage(language)
 window.addEventListener('hashchange',()=>{if(['research','markets','econ','leaders'].includes(page)){pageRender();window.scrollTo(0,0)}})
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){if(b.dataset.tab==='industry-web')location.href='industry-web.html?symbol='+symbol;else location.hash=b.dataset.tab}})
 refreshPublicData()
 if(page==='markets')window.addEventListener('siw:cycle-refresh',()=>refreshPublicData(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastRefresh>15*60*1000)refreshPublicData()})
 setInterval(()=>{if(!document.hidden)refreshPublicData()},15*60*1000)

}
activate()


})();