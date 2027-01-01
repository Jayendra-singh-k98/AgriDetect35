// Indexed by the sorted class names in the training CSV.
const crops=[
['🍅','Tomato','टमाटर',28,37],['🥔','Potato','आलू',20,22],['🌽','Maize','मक्का',7,10],
['🍎','Apple','सेब',0,3],['🍇','Grape','अंगूर',11,14],['🫑','Bell pepper','शिमला मिर्च',18,19],
['🍓','Strawberry','स्ट्रॉबेरी',26,27],['🍑','Peach','आड़ू',16,17],['🍒','Cherry','चेरी',5,6],
['🍊','Orange','संतरा',15,15],['🎃','Squash','कद्दू वर्ग',25,25],['🫐','Blueberry','ब्लूबेरी',4,4],
['🌱','Soybean','सोयाबीन',24,24],['🌿','Raspberry','रसभरी',23,23]]
const healthy=['Healthy appearance','स्वस्थ दिखने वाला पत्ता',0,'No clear match to a covered disease','सूची में शामिल रोग का स्पष्ट संकेत नहीं']
const early=['Early blight','अगेती झुलसा रोग',1,'Brown spots with rings on older leaves','पुराने पत्तों पर छल्लेदार भूरे धब्बे']
const late=['Late blight','पछेती झुलसा रोग',2,'Rapidly spreading, water-soaked dark patches','तेज़ी से फैलते पानी जैसे गीले गहरे धब्बे']
const bacterial=['Bacterial spot','जीवाणु धब्बा रोग',3,'Small dark spots that may merge','छोटे गहरे धब्बे जो आपस में मिल सकते हैं']
const mildew=['Powdery mildew','चूर्णिल आसिता',1,'White powdery patches','सफेद चूर्ण जैसे धब्बे']
const guide=[
['Apple scab','सेब का स्कैब',1,'Olive-green or dark velvety spots','जैतूनी या गहरे मखमली धब्बे'],
['Black rot','काली सड़न',1,'Brown spots with purple edges','बैंगनी किनारों वाले भूरे धब्बे'],
['Cedar apple rust','सीडर एप्पल रतुआ',1,'Round yellow-orange spots','गोल पीले या नारंगी धब्बे'],
healthy,healthy,mildew,healthy,
['Gray leaf spot','धूसर पत्ती धब्बा',1,'Long gray patches between veins','नसों के बीच लंबे धूसर धब्बे'],
['Common rust','सामान्य रतुआ',1,'Raised rusty brown pustules','उभरे हुए जंग जैसे भूरे दाने'],
['Northern leaf blight','उत्तरी पत्ती झुलसा',1,'Long tan lesions with tapered ends','हल्के भूरे लंबे धब्बे जिनके सिरे पतले हों'],healthy,
['Black rot','काली सड़न',1,'Tan spots with tiny black dots','भूरे धब्बों में छोटे काले बिंदु'],
['Esca','एस्का रोग',1,'Striped discoloration between veins','नसों के बीच बदरंग धारियाँ'],
['Isariopsis leaf blight','इसारियोप्सिस पत्ती झुलसा',1,'Irregular brown patches','अनियमित भूरे धब्बे'],healthy,
['Citrus greening','सिट्रस ग्रीनिंग',4,'Uneven yellow mottling across the midrib','मध्य शिरा के दोनों ओर असमान पीलापन'],
bacterial,healthy,bacterial,healthy,early,late,healthy,healthy,healthy,mildew,
['Leaf scorch','पत्ती झुलसन',1,'Purple spots and scorched margins','बैंगनी धब्बे और झुलसे किनारे'],healthy,bacterial,early,late,
['Leaf mold','पत्ती फफूंद',1,'Yellow spots with olive growth underneath','पीले धब्बे और नीचे जैतूनी परत'],
['Septoria leaf spot','सेप्टोरिया पत्ती धब्बा',1,'Small gray spots with dark edges','गहरे किनारों वाले छोटे धूसर धब्बे'],
['Two-spotted spider mite','दो धब्बों वाली मकड़ी',5,'Tiny pale specks and fine webbing','छोटे फीके बिंदु और महीन जाला'],
['Target spot','लक्ष्य धब्बा रोग',1,'Brown spots with concentric rings','गोल छल्लों वाले भूरे धब्बे'],
['Yellow leaf curl virus','पीला पत्ती मोड़क विषाणु',6,'Upward curling and yellow leaf edges','ऊपर मुड़े पत्ते और पीले किनारे'],
['Tomato mosaic virus','टमाटर मोज़ेक विषाणु',7,'Mixed light and dark green patches','हल्के और गहरे हरे चकत्ते'],healthy]
const advice=[
['No cause identified','कारण की पहचान नहीं हुई','Keep checking new leaves. This result cannot rule out other problems.','नए पत्ते देखते रहें। दूसरी समस्याएँ फिर भी हो सकती हैं।'],
['Fungal infection','फफूंद का संक्रमण','Keep foliage dry when watering. Ask a crop specialist whether to remove affected leaves.','सिंचाई में पत्ते सूखे रखें। प्रभावित पत्ते हटाने से पहले कृषि विशेषज्ञ से पूछें।'],
['A fungus-like pathogen','फफूंद जैसा रोगजनक','Avoid moving affected plants. Seek urgent advice from a local crop specialist.','प्रभावित पौधों को दूसरी जगह न ले जाएँ। तुरंत कृषि विशेषज्ञ से सलाह लें।'],
['Bacterial infection','जीवाणु संक्रमण','Avoid handling wet plants. Clean tools between plants.','गीले पौधों को छूने से बचें। हर पौधे के बाद औज़ार साफ़ करें।'],
['Bacteria spread by citrus psyllids','सिट्रस सिल्ला कीट से फैलने वाले जीवाणु','Do not move plant material. Contact your local agriculture office promptly.','पौधे का कोई भाग बाहर न ले जाएँ। तुरंत स्थानीय कृषि कार्यालय से संपर्क करें।'],
['Mites feeding on leaves','पत्तों का रस चूसने वाली माइट','Inspect leaf undersides with a magnifier. Ask an expert to confirm mites.','लेंस से पत्ते के नीचे देखें। विशेषज्ञ से माइट की पुष्टि कराएँ।'],
['A virus carried by whiteflies','सफेद मक्खी से फैलने वाला विषाणु','Check leaf undersides for whiteflies and ask about local pest control.','पत्तों के नीचे सफेद मक्खी देखें और स्थानीय कीट नियंत्रण की सलाह लें।'],
['A virus spread through contact','संपर्क से फैलने वाला विषाणु','Wash hands and clean tools before touching other plants.','दूसरे पौधों को छूने से पहले हाथ और औज़ार साफ़ करें।']]
const guidance={
 20:['Alternaria fungi','अल्टरनेरिया फफूंद','Check lower leaves first. Remove affected lower leaves only after confirmation. Water at the base.','पहले निचले पत्ते देखें। पुष्टि के बाद ही प्रभावित निचले पत्ते हटाएँ। जड़ में पानी दें।'],
 21:advice[2],
 29:['Alternaria fungi','अल्टरनेरिया फफूंद','Look for rings on older leaves. After confirmation, remove affected lower leaves and avoid splashing soil onto the plant.','पुराने पत्तों पर छल्ले देखें। पुष्टि के बाद प्रभावित निचले पत्ते हटाएँ और मिट्टी के छींटों से पौधे को बचाएँ।'],
 31:['Fungal growth in humid conditions','नमी में बढ़ने वाली फफूंद','Improve airflow and avoid wetting the leaves. Ask a specialist to check the underside.','हवा का आवागमन बढ़ाएँ और पत्ते भिगोने से बचें। विशेषज्ञ को पत्ते की निचली सतह दिखाएँ।']
}

export function describe(record,hi){
 const i=Number(hi),n=record.index,g=guide[n],a=guidance[n]||advice[g[2]]
 const crop=crops.find(c=>n>=c[3]&&n<=c[4])[1+i]
 return {...record,crop,disease:g[i],healthy:!g[2],cause:a[i],signs:g[3+i],care:a[2+i],
 confidence:Math.round(1000*record.score)/10}
}
export function distribution(list,key){
 const counts=new Map()
 for(const item of list)counts.set(item[key],(counts.get(item[key])||0)+1)
 return Array.from(counts,([name,value])=>({name,value}))
}
export { crops,guide }
