import pathlib,random,re,json,base64,numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression
random.seed(3);D=2048
def feats(s):
    w=re.sub(r'[^a-z0-9 ]+',' ',s.lower().replace("'",'')).split();w=['#' if x.isdigit() else x for x in w]
    f=['w:'+x for x in w]+['b:'+a+' '+b for a,b in zip(['^']+w,w+['$'])]
    for x in w:
        t='<'+x+'>'
        for n in(3,4): f+=['c:'+t[i:i+n] for i in range(len(t)-n+1)]
    o=set()
    for g in f:
        h=2166136261
        for c in g: h=((h^ord(c))*16777619)&0xffffffff
        o.add((h^(h>>15))%D)
    return sorted(o)
T={
'overview':"sales;how things are going;my numbers;an overview;how the store is doing;performance;key numbers;the business;a summary of the shop;main stats;how we are doing;how the shop did",
'revenue':"revenue;income;money coming in;total sales;sales total;turnover;how much money we made;earnings;gross sales;how much we sold;takings;what we made;what we took in;what we earned;money we made",
'orderscount':"order count;number of orders;how many orders;order volume;orders per day;total number of orders;how many purchases;purchase count",
'aov':"average order value;aov;basket size;average order;average basket;how much people spend per order;typical order value;average spend;average cart value",
'conversion':"conversion;conversion rate;how many visitors buy;percent of visitors who buy;checkout rate;how well we convert;visitor to buyer rate",
'visits':"visits;traffic;visitors;site traffic;how many people come to the site;sessions;page visits;web traffic;how many people visited;website visitors;people on the site;footfall online",
'refunds':"refunds;returns;refund count;refunded orders;how many returns;money back requests;people returning things;how many refunds;people sending things back;return rate;what came back",
'products':"top products;best sellers;best selling items;popular products;what sells;product ranking;top items;which products do best;most popular items;what is selling;what flies off the shelves;hottest items;biggest sellers;what people buy most;bestsellers;top selling products;our products",
'orders':"recent orders;latest orders;the orders table;order list;list of orders;new orders;my orders;last few orders;orders that came in;who ordered",
'ship':"orders to ship;unfulfilled orders;what needs shipping;what i need to ship;open orders;orders waiting to go out;pending shipments;what to pack;orders not shipped yet;unshipped orders;packages to send;what still has to go out;boxes to send out;orders i havent sent;the shipping queue;shipping list",
'stock':"low stock;inventory;stock levels;items running out;what is running low;products almost sold out;what to reorder;stock;things to restock;low inventory;items nearly gone;what is about to run out;products running short;almost out of stock;what we are out of;what i should restock"}
T={k:v.split(';') for k,v in T.items()}
P={
'add':"{t};show me {t};show {t};add {t};i want to see {t};can you show me {t};give me {t};let me see {t};i need {t};what about {t};put {t} on here;add a widget for {t};track {t};keep an eye on {t};warn me about {t};tell me about {t};how is {t};how are {t} doing;what is {t};what are {t};can i get {t} on the page;also {t};i would like {t};show a chart of {t};graph {t};plot {t} over time;{t} chart;{t} this week;{t} last 90 days;{t} for the last # days;{t} for the month;a graph of {t} please;display {t};bring up {t};pull up {t};whats our {t};monitor {t};view {t};{t} under #;see {t};{t} over the last quarter;{t} last month;{t} in the past # days;{t} since last week;list {t};list all {t};need to know {t};tell me which {t};i need to see {t} this month;are {t} ok;anything on {t};check {t};let me know about {t};watch {t};include {t};{t} from the last # days;{t} for the past week;{t} by day;{t} last quarter;i want to track {t} every day;{t} numbers;what about {t} last month;get me {t}",
'remove':"remove {t};delete {t};hide {t};get rid of {t};take away {t};i dont need {t};drop {t};take {t} off;i dont want {t} anymore;lose {t};no more {t};kill {t};close {t};take out {t};stop showing {t};i dont care about {t};ditch {t};scrap {t};toss {t};dump {t};not interested in {t};im not interested in {t};bin {t};i can live without {t};{t} can go;{t} isnt useful;no {t};throw out {t};{t} is useless;take {t} away;clear out {t};we dont need {t}",
'bigger':"make {t} bigger;enlarge {t};{t} should be larger;make {t} full width;expand {t};wider {t};make {t} wide;blow up {t};{t} bigger;stretch {t};more room for {t};increase the size of {t}",
'smaller':"make {t} smaller;shrink {t};{t} should be smaller;make {t} narrower;reduce {t};{t} takes too much space;{t} smaller;make {t} half width;{t} is too big;less room for {t}",
'first':"move {t} to the top;put {t} first;{t} at the top;{t} first;bring {t} up;start with {t};move {t} up top;i want {t} at the top;pin {t} to the top;put {t} above everything;{t} should come first;i want {t} first;i want to see {t} first;stick {t} at the top;{t} goes on top;lead with {t};move {t} up;make {t} the first thing",
'last':"move {t} to the bottom;put {t} last;{t} at the bottom;{t} last;move {t} to the end;push {t} down;{t} should be at the bottom;put {t} below everything;send {t} to the bottom;stick {t} at the end;stick {t} at the bottom;{t} can go at the end;move {t} down;{t} goes last",
'bars':"make {t} a bar chart;use bars for {t};{t} as bars;change {t} to a bar chart;bar chart for {t};turn {t} into bars;switch {t} to bars",
'line':"make {t} a line chart;use a line for {t};{t} as a line;change {t} to a line chart;line chart for {t};turn {t} into a line;switch {t} to a line"}
N={
'compact':"make it compact;compact;denser;make it denser;tighten it up;too much space;fit more on the screen;less padding;condensed view;squeeze it all in;more compact please;use compact mode;tighter layout;make everything smaller;cram more in;cram it in;squeeze more in;pack more in;pack it tighter;i want to see more at once;smaller gaps;reduce the spacing",
'roomy':"more space;roomier;make it roomy;comfortable layout;too cramped;spread it out;more padding;less dense;more breathing room;give it some air;undo compact mode;too tight;looser layout;let it breathe;looks crowded;its too crowded;bigger gaps;increase the spacing;feels cluttered give it room",
'undo':"undo;undo that;go back;revert;revert that;take that back;never mind;put it back;undo the last change;that was wrong go back;oops;reverse that;cancel that change",
'clear':"clear everything;start over;reset;remove everything;delete it all;clear the page;wipe it;empty the dashboard;start from scratch;remove all widgets;clean slate;reset the dashboard;wipe everything;wipe the page;get rid of everything;take everything off;blank page;begin again;clear it all"}
ref=['it','that','the chart','the graph']
O="""hello;hi there;what can you do;who are you;who made you;write me a poem;what is the weather;email my customers;send a discount code to everyone;change the price of the tote;how do i add a new product to the store;why did sales drop in march;compare this month with last year;what should i do to grow;explain why conversion fell;which customer spends the most;make the background green;change the colors;use a dark theme;add a pie chart of countries;show me a map of customers;ship all the orders now;refund order #;cancel the order from mara;connect to my email;export this to excel;download a report;translate to spanish;tell me a joke;what is the capital of france;predict next month;forecast sales for next year;who are my best customers;show customer ages;add a calendar;add a todo list;rename the store;what is a delta;how does this work;is this free;can you code;write a product description;give me marketing ideas;how much tax do i owe;show ad spend;what did facebook ads cost;show reviews;staff schedule;how many employees do i have;thanks;ok;cool;what is my profit margin;show shipping costs;is the wool throw worth keeping;should i raise prices;what day is busiest;when do people buy;why are returns up;which product is refunded most;what do you think;help;build me a form;add a button that emails people;play music;show my bank balance;log out;show me supplier contacts;what happened yesterday at noon;compare totes and mugs;summarize this for my boss;which orders are from canada;group orders by country;how old is the oldest order;text me about new orders;notify me when an order comes in;email me when stock is low;why is traffic falling;why did revenue go up;what caused the refunds;sales by country;sales by region;revenue by channel;orders per employee;make the page pink;change the font;use my logo;good morning;how are you;recommend a price;draft an email;write a newsletter;who is my most loyal customer;who bought the mug;delete my account;delete the product;remove the tote from the store;mark all orders as shipped;print shipping labels;how can i get more visitors;how do i lower refunds;explain conversion rate;what does average order value mean""".split(';')
pre=['','','','','','please ','can you ','could you ','hey ','ok now ','now ','then ','lets ','id like you to ','just '];suf=['','','','','',' please',' now',' thanks',' for me',' on my dashboard',' here']
def typo(s):
    if len(s)>6 and random.random()<.12:
        i=random.randrange(1,len(s)-2);s=random.choice([s[:i]+s[i+1:],s[:i]+s[i+1]+s[i]+s[i+2:]])
    return s
def fix(s): return typo(random.choice(pre)+s+random.choice(suf)).strip()
X=[]
def add(s,a,t): X.append((fix(s.replace('#',str(random.randint(3,60)))),a,t))
for a,ps in P.items():
    ps=ps.split(';')
    for t,vs in T.items():
        for v in vs:
            for p in random.sample(ps,min(len(ps),9 if a=='add' else 5)):
                add(p.replace('{t}',random.choice(['','','the ','my '])+v),a,t)
    if a!='add':
        for r in ref:
            for p in ps:
                for _ in range(3): add(p.replace('{t}',r),a,'none')
for t,vs in T.items():
    for v in vs:
        for _ in range(4): add(v,'add',t)
for a,ps in N.items():
    for s in ps.split(';'):
        for _ in range(14): add(s,a,'none')
for s in O:
    for _ in range(14): add(s,'other','other')
random.shuffle(X)
def mat(S):
    r=[];c=[]
    for i,s in enumerate(S):
        f=feats(s);r+=[i]*len(f);c+=f
    return csr_matrix((np.ones(len(c),np.float32),(r,c)),(len(S),D))
XM=mat([x[0] for x in X]);out={'D':D,'heads':[]};W=[]
for k in(1,2):
    m=LogisticRegression(C=3,max_iter=400,class_weight='balanced').fit(XM,[x[k] for x in X])
    s=np.abs(m.coef_).max()/127;q=np.round(m.coef_/s).astype(np.int8);W.append((m.classes_,q*s,m.intercept_))
    out['heads'].append({'c':list(m.classes_),'s':float(s),'b':[round(float(v),4) for v in m.intercept_],'w':base64.b64encode(q.tobytes()).decode()})
(pathlib.Path(__file__).resolve().parent.parent/'public/model.js').write_text('/* Tiny intent model: hashed words and letter groups into two linear layers. Trained by train.py. */\nexport const MODEL='+json.dumps(out)+';\n')
# hand-written test set, phrased apart from the templates
TEST="""give me a quick rundown of the shop|add|overview;how much cash did we bring in|add|revenue;do we get many people on the site|add|visits;am i about to sell out of anything|add|stock;what are folks buying the most|add|products;how big is a typical order|add|aov;which parcels haven't left yet|add|ship;who bought something recently|add|orders;how much is being returned|add|refunds;do visitors actually buy|add|conversion;total income past week|add|revenue;graph the number of orders|add|orderscount;plot visits for 90 days|add|visits;i'd like to keep tabs on inventory|add|stock;show aov|add|aov;best sellers please|add|products;can i have a list of recent orders|add|orders;show returns by day|add|refunds;i want conversion on here too|add|conversion;show unfulfilled|add|ship;trash the refunds widget|remove|refunds;the traffic thing can go away|remove|visits;we can lose the best sellers|remove|products;please remove low stock|remove|stock;take the orders table off the page|remove|orders;don't need revenue|remove|revenue;revenue chart should span the whole page|bigger|revenue;make the orders table wider|bigger|orders;widen inventory|bigger|stock;make best sellers less wide|smaller|products;shrink the revenue graph|smaller|revenue;inventory goes at the very top|first|stock;bump orders to the top|first|orders;put conversion up front|first|conversion;move refunds to the very bottom|last|refunds;revenue can sit at the bottom|last|revenue;turn the chart into bars|bars|none;show visits as bars|bars|visits;back to a line chart|line|none;too much white space|compact|none;tighter please|compact|none;it feels cramped|roomy|none;give things more room|roomy|none;undo please|undo|none;put it back how it was|undo|none;start fresh|clear|none;delete all the widgets|clear|none;what's the meaning of life|other|other;order me a pizza|other|other;who are my vip customers|other|other;make a logo for me|other|other;why did orders dip on tuesday|other|other;give everyone 10 percent off|other|other;show sales tax owed|other|other;add a map|other|other;how do i set up shipping|other|other;break revenue down by state|other|other;remind me tomorrow|other|other;change the mug price to 20|other|other;what's a good conversion rate|other|other""".split(';')
V=[t.split('|') for t in TEST];M=mat([v[0] for v in V]);pr=[]
for c,w,b in W:
    z=M@w.T+b;z=np.exp(z-z.max(1,keepdims=True));z/=z.sum(1,keepdims=True);pr.append((c[z.argmax(1)],z.max(1)))
print(len(X),'train; bytes',sum(w[1].size for w in W))
for th in(0,.5,.6,.7,.8):
    ok=wrong=esc=0;bad=[]
    for i,(s,a,t) in enumerate(V):
        ga,gt=pr[0][0][i],pr[1][0][i];conf=min(pr[0][1][i],pr[1][1][i])
        if conf<th or 'other' in(ga,gt): 
            esc+=1
            if th==.7 and a!='other':bad.append(('esc',s,ga,gt,round(conf,2)))
        elif(ga,gt)==(a,t):ok+=1
        else:wrong+=1;bad.append((s,ga,gt,round(conf,2)))
    print(th,'local ok',ok,'wrong',wrong,'to big model',esc,'of',len(V))
    if th==.7:print(*bad,sep='\n')
