'use strict';
// Each stage has its own coordinate system (724 × 724). Marker positions match
// the original schematic. The listed sizes refer to organisms, not these drawings.
const pt=(name,x,y,desc)=>({name,x,y,desc});
const stage=(name,asset,lead,parts)=>({name,asset,lead,parts});
const PROTISTS={
 para:{name:'ゾウリムシ',latin:'Paramecium caudatum',group:'繊毛虫類（アルベオラータ）',size:'体長 約180〜300 µm',habitat:'池・水田などの淡水。細菌の多い水域で見られる。',nutrition:'繊毛の動きで水流を作り、細菌などを口溝から取り込む。食胞内で消化する。',movement:'体表の多数の繊毛を協調して動かす。',reproduction:'通常は二分裂。接合では小核由来の遺伝情報を交換する。接合そのものでは個体数は増えない。',observe:'スリッパ状の輪郭、体表の繊毛、水分を集めて排出する収縮胞、大核と小核の違いを観察する。',sources:['paramecium','protists'],stages:[stage('全体像','para','繊毛で移動し、口溝に食物を集める単細胞生物。',[
 pt('繊毛',151,219,'体表の短い繊維。協調運動で水中を進み、口溝へ水流をつくる。'),
 pt('口溝・細胞口',414,355,'体表のくぼみから細胞口へ細菌などを運ぶ。口溝と細胞口は区別されるが、模式図では一続きに簡略化。'),
 pt('大核',326,338,'栄養成長時の遺伝子発現を主に担う大きな核。'),
 pt('小核',374,367,'生殖・接合時の遺伝情報の継承を担う小さな核。'),
 pt('食胞',268,278,'取り込んだ食物を膜で囲んだ区画。酵素で消化し、栄養を吸収する。'),
 pt('収縮胞',240,185,'浸透によって入った過剰な水を集めて周期的に排出する。もう一つは後端近くにある。')
 ])]},
 amo:{name:'アメーバ',latin:'Amoeba proteus（オオアメーバ）',group:'アメーボゾア',size:'大きな個体では最大径 約600 µm以上',habitat:'淡水の底泥や水草の表面など。',nutrition:'仮足で細菌や小型生物などを包み、食胞をつくって消化する（食作用）。',movement:'アクチンなどが関与する細胞骨格の変化と細胞質の流動で仮足を伸ばす。',reproduction:'主に核分裂に続く二分裂。',observe:'固定した外形がなく、仮足の形成と細胞質の流れに伴って形を変える。',sources:['amoeba','protists'],stages:[stage('全体像','amo','輪郭が変化する単細胞生物。仮足は移動と食作用に関わる。',[
 pt('仮足',445,138,'一時的な細胞の突出。細胞骨格と細胞質の流動によって形を変え、移動や摂食に用いる。'),
 pt('核',343,346,'DNAを含み、遺伝情報の利用や細胞分裂を調節する。'),
 pt('食胞',417,415,'食作用により取り込んだ食物を消化する区画。'),
 pt('収縮胞',224,369,'細胞内の余分な水を排出し、浸透圧調節に関わる。'),
 pt('細胞質',260,453,'内部には細胞質基質と小器官がある。流動する細胞質が形の変化に関与する。'),
 pt('細胞膜',115,422,'細胞の外側を囲む膜。仮足の形成に伴って形を変える。')
 ])]},
 chl:{name:'クラミドモナス',latin:'Chlamydomonas reinhardtii',group:'緑藻類（緑色植物）',size:'細胞体の直径 約5〜10 µm',habitat:'淡水や湿った土壌。',nutrition:'葉緑体で光合成。条件によって酢酸などの有機物を利用できる。',movement:'前端の2本の鞭毛で泳ぐ。眼点と光受容タンパク質が走光性に関わる。',reproduction:'無性生殖では母細胞内で分裂して娘細胞を形成する。栄養条件などに応じて配偶子を形成し、有性生殖も行う。',observe:'2本の鞭毛、カップ状の葉緑体、眼点、ピレノイドを探す。',sources:['chlam','chlamSize'],stages:[stage('全体像','chlProto','カップ状の葉緑体をもつ単細胞緑藻。',[
 pt('鞭毛',229,130,'前端から伸びる2本の鞭毛。運動によって水中を泳ぐ。'),
 pt('眼点',475,417,'カロテノイドを含む色素顆粒の層とその近くの光受容タンパク質が光の方向の感知に関わる。'),
 pt('葉緑体',250,478,'単一の大きなカップ状葉緑体。光合成を行う。'),
 pt('ピレノイド',362,525,'葉緑体内のRubiscoが集まる構造。無機炭素を濃縮する仕組みに関与し、光合成を助ける。'),
 pt('核',362,395,'遺伝情報を保持する。葉緑体とは別の膜区画。'),
 pt('収縮胞',322,285,'前端付近にある収縮胞。細胞内の余分な水を排出する。'),
 pt('細胞壁',219,416,'細胞を覆う層。C. reinhardtii の壁は主に糖タンパク質であり、植物のセルロース壁と異なる。')
 ])]},
 eugl:{name:'ミドリムシ',latin:'Euglena gracilis',group:'ユーグレナ類（ユーグレノゾア）',size:'細胞体 約50 µm × 10 µmの例',habitat:'池などの淡水、有機物を含む環境。',nutrition:'光合成で有機物をつくり、条件によって溶存有機物も利用する。',movement:'外に伸びる主な鞭毛で泳ぐ。ペリクルの構造により変形することもある。',reproduction:'縦方向の二分裂によって増殖する。',observe:'紡錘形、赤い眼点、緑色の葉緑体、パラミロン顆粒。見える鞭毛と細胞形態を確認する。',sources:['euglena','paramylon','pellicle'],stages:[stage('全体像','eugl','光合成と有機物利用の能力をもつ単細胞生物。',[
 pt('鞭毛',551,74,'前端の貯留部から外へ伸びる鞭毛が遊泳を担う。短いもう一本は通常外へ伸びない。'),
 pt('眼点',408,170,'赤い色素顆粒が近くの光受容器への光を遮ることで、光の方向を知ることに関わる。'),
 pt('葉緑体',425,267,'光合成を行う緑色の小器官。図では複数の葉緑体を代表的に示す。'),
 pt('核',365,365,'遺伝情報を保持する膜区画。'),
 pt('ペリクル',275,456,'膜の直下のタンパク質帯などからなる表層構造。形を保ち、変形にも関与する。セルロース細胞壁ではない。'),
 pt('パラミロン',406,426,'β-1,3-グルカンからなる貯蔵多糖。デンプンとは異なる。'),
 pt('貯留部',348,191,'前端のくぼみ。鞭毛が起始し、収縮胞の排水にも関係する。')
 ])]},
 vol:{name:'ボルボックス',latin:'Volvox carteri',group:'緑藻類（ボルボックス系列）',size:'群体（個体）直径 数百 µm、最大約500 µmの例',habitat:'池などの淡水。',nutrition:'緑色の葉緑体で光合成する。',movement:'球の表面を構成する多数の体細胞の鞭毛で泳ぐ。',reproduction:'内部の生殖細胞（gonidia）が分裂して娘群体を形成する。条件に応じて有性生殖も行う。',observe:'単独の巨大な細胞ではない。細胞外基質中の多数の体細胞と少数の大きな生殖細胞を見分ける。',sources:['volvox','volSize'],stages:[
 stage('群体全体','vol','球状の群体（個体）。多数の体細胞と生殖細胞が役割を分担する。',[
 pt('体細胞',363,112,'表面に並ぶ小型の細胞。鞭毛による移動などを担う。選択して構成細胞の詳細へ進める。'),
 pt('生殖細胞',397,230,'内部にある大きな細胞。無性生殖で娘群体を形成する。'),
 pt('娘群体',275,429,'生殖細胞の分裂で形成された新しい群体。成長後、母群体から放出される。'),
 pt('細胞外基質',358,480,'細胞を保持する透明な細胞外基質。細胞の配置と群体の形を支える。')
 ]),stage('構成細胞','volCell','体細胞と生殖細胞を別々に拡大。2図は同じ縮尺ではない。',[
 pt('体細胞の鞭毛',105,174,'体細胞に2本ある鞭毛。群体の移動を担う。'),
 pt('体細胞の葉緑体',142,416,'光合成の場となる葉緑体。'),
 pt('体細胞の眼点',283,372,'光の方向を感知する仕組みに関与する。'),
 pt('生殖細胞（gonidium）',510,363,'大きく、通常は鞭毛をもたない。分裂によって新しい群体を生じる。'),
 pt('生殖細胞の葉緑体',588,427,'光合成を行う葉緑体。')
 ])]},
 dic:{name:'キイロタマホコリ',latin:'Dictyostelium discoideum',group:'細胞性粘菌（アメーボゾア）',size:'単細胞 約10 µm、子実体 高さ約1〜2 mmの例',habitat:'湿った土壌・腐植など。',nutrition:'栄養成長期は細菌を食作用で取り込む。飢餓になると集合する。',movement:'単細胞は仮足で動く。集合後は細胞同士が協調して移動体をつくる。',reproduction:'単細胞期は分裂。飢餓時には多数の細胞が集合し、移動体から柄細胞と胞子に分化する。胞子が発芽して単細胞に戻る。ここでは無性の社会性生活環を扱う。',observe:'各細胞の境界を保ったまま集合・分化する。巨大な多核細胞になる変形体とは区別する。',sources:['dicty','dicSize'],stages:[
 stage('1 単細胞','dicSingle','細菌が豊富な間は個々の細胞が摂食・分裂する。',[
 pt('仮足',171,337,'細胞の突出。移動と細菌の取り込みに使う。'),pt('核',375,362,'一個のアメーバ状細胞の核。'),pt('食胞',300,395,'食作用で取り込んだ細菌などを消化する。'),pt('周囲の細菌',340,607,'栄養成長期の食物。図では代表的な桿菌を模式化。')]),
 stage('2 集合','dicAgg','飢餓時、細胞間のcAMPシグナルに応答して細胞が集まる。',[
 pt('個々の細胞',176,308,'それぞれが細胞膜をもつ独立したアメーバ状細胞。融合して一つの多核細胞になるわけではない。'),pt('集合の中心',362,362,'多くの細胞がシグナルに応答し集まり、多細胞の集合体を形成する。'),pt('集合方向（模式）',166,352,'cAMPの濃度変化に応じて細胞が移動する。破線は進行方向の概念図。')]),
 stage('3 移動体','dicSlug','集合後の細胞がまとまり、ナメクジ状の移動体となる。',[
 pt('前部の細胞',591,309,'前方には柄細胞に分化する予定の細胞が多い。図では色で大まかな分布を示す。'),pt('後部の細胞',250,400,'後方には胞子へ分化する予定の細胞が多い。各細胞は独立した膜を保つ。'),pt('移動体全体',418,362,'多数の細胞が協調して移動する段階。条件によって移動を省略することもある。')]),
 stage('4 子実体','dicFruit','柄細胞と胞子が分化する。柄が胞子塊を持ち上げる。',[
 pt('胞子塊',362,243,'生存可能な胞子が集まる。散布されて新しい生息場所へ移る。'),pt('柄',360,448,'主に柄細胞からなる支持構造。分化した柄細胞は最終的に死ぬ。')]),
 stage('5 胞子・発芽','dicSpore','胞子が散布され、適した条件で発芽して単細胞へ戻る。',[
 pt('胞子',365,315,'耐久性をもつ細胞。散布され、条件がよくなると発芽する。'),pt('発芽後の細胞',362,590,'胞子から出たアメーバ状細胞が再び細菌を食べ、分裂する。')])
 ]},
 sap:{name:'ミズカビ',latin:'Saprolegnia 属（代表的な生活環）',group:'卵菌類（ストラメノパイル）',size:'菌糸幅 数十 µm、遊走子嚢 数百 µmの例（種差が大きい）',habitat:'淡水中の有機物や水生生物の体表など。腐生種・寄生種がある。',nutrition:'菌糸状の体が外部へ酵素を分泌し、分解した有機物を吸収する。',movement:'菌糸は基質上に伸長する。遊走子は2本の異なる型の鞭毛で遊泳する。',reproduction:'無性生殖では遊走子嚢から一次遊走子が放出され、被嚢後に二次遊走子が出る例がある。有性生殖では造卵器と造精器が関与し卵胞子をつくる。',observe:'菌糸状でも酵母などの真菌とは別系統。遊走子嚢と遊走子の形、造卵器内の卵胞子を確認する。',sources:['sapro','saproSize','saproVideo'],stages:[
 stage('1 菌糸状の体','hypha','分枝した菌糸状の体。栄養を吸収しながら伸長する。',[
 pt('菌糸',300,465,'枝分かれする細長い体。多くの領域は隔壁がなく、細胞質に多数の核が分布する。'),pt('核',345,303,'真核生物の核。栄養体は多核の菌糸状構造となる。'),pt('伸長部',360,115,'先端で壁や膜を形成しながら伸び、栄養源へ広がる。')]),
 stage('2 遊走子嚢','sporang','菌糸の先端などに遊走子嚢を形成し、内部で遊走子が分化する。',[
 pt('遊走子嚢',362,220,'無性生殖に関わる嚢。内部で多数の遊走子が形成される。'),pt('形成中の遊走子',362,161,'分化した細胞が放出されて水中を遊泳する。'),pt('隔壁',362,343,'遊走子嚢と菌糸状の栄養体を区切る。')]),
 stage('3 二次遊走子','zoospore','一次遊走子が被嚢した後に出る二次遊走子の代表例。腎臓形で、側面に鞭毛をもつ。',[
 pt('鞭毛（毛状）',565,266,'毛状突起をもつ前向きの鞭毛。水中での推進に関与する。'),pt('鞭毛（滑らか）',592,453,'滑らかなもう一本の鞭毛。遊泳に関与する。'),pt('核',342,345,'遺伝情報を保持する。遊走子は適した場所で被嚢し、発芽して菌糸状の体を形成する。')]),
 stage('4 有性生殖','oog','有性生殖の代表例。造卵器内に厚い壁をもつ卵胞子が形成される。',[
 pt('造卵器',362,222,'雌性配偶子に関わる構造。図では卵胞子形成後の例を描いている。'),pt('卵胞子',320,175,'受精によって形成される耐久性のある胞子。条件が整うと発芽する。'),pt('造精器',493,244,'雄性配偶子形成に関わり、造卵器に接して受精に関与する。')])
 ]}
};
const PROTO_SOURCES={
 protists:['OpenStax Biology — Characteristics / Groups of Protists','https://openstax.org/books/biology/pages/23-2-characteristics-of-protists'],
 paramecium:['国立環境研究所：Paramecium Morphology','https://www.nies.go.jp/chiiki1/protoz/morpho/ciliopho/parameci.htm'],
 amoeba:['国立環境研究所：Amoeba Morphology','https://www.nies.go.jp/chiiki1/protoz/morpho/flagella/amoeba.htm'],
 chlam:['Chlamydomonas reinhardtii の形態と炭素濃縮機構','https://pmc.ncbi.nlm.nih.gov/articles/PMC6211829/'],
 chlamSize:['University of Georgia — Chlamydomonas genome details','https://plantgenome.uga.edu/genome-by-species/Chlre'],
 euglena:['国立環境研究所：Euglena Morphology','https://www.nies.go.jp/chiiki1/protoz/morpho/flagella/euglena.htm'],
 paramylon:['Bioproducts From Euglena gracilis','https://pmc.ncbi.nlm.nih.gov/articles/PMC6530250/'],
 pellicle:['Immunological and structural evidence for patterned intussusceptive surface growth','https://pmc.ncbi.nlm.nih.gov/articles/PMC2109709/'],
 volvox:['Volvox and volvocine green algae','https://link.springer.com/article/10.1186/s13227-020-00158-7'],
 volSize:['Volvox carteri, cell-type specific transcripts','https://link.springer.com/article/10.1186/s12864-023-09558-0'],
 dicty:['Evolutionary crossroads: Dictyostelium discoideum','https://pmc.ncbi.nlm.nih.gov/articles/PMC3014629/'],
 dicSize:['Dictyostelium model and cell/fruiting-body size','https://pmc.ncbi.nlm.nih.gov/articles/PMC3782363/'],
 sapro:['Saprolegniosis in aquaculture and how to control it?','https://onlinelibrary.wiley.com/doi/10.1002/aff2.200'],
 saproSize:['Uncharted Diversity and Ecology of Saprolegniaceae','https://pmc.ncbi.nlm.nih.gov/articles/PMC9645278/'],
 saproVideo:['日本生物物理学会：ミズカビの遊走子の動画','https://biophys.jp/video/detail.php?id=512']
};
