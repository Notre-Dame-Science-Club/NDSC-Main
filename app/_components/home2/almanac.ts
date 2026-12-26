export type Entry = {date:string; group:string; year:number; title:string; description:string; source:string};
export const events:Entry[] = [
  {"date":"01-01","group":"People","year":1894,"title":"Satyendra Nath Bose","description":"At the University of Dhaka, Bose found a new way to count light quanta. His work gave bosons their name.","source":"https://en.banglapedia.org/index.php?title=Bose%2C_Satyendra_Nath"},
  {"date":"01-08","group":"People","year":1942,"title":"Stephen Hawking","description":"His work on black holes brought quantum physics into the study of gravity.","source":"https://www.cam.ac.uk/stories/stephen-hawking"},
  {"date":"01-14","group":"Science days","year":0,"title":"World Logic Day","description":"What can you conclude from a set of statements? Try finding a counterexample to a familiar rule.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"01-29","group":"People","year":1926,"title":"Abdus Salam","description":"Salam helped explain how electromagnetism and the weak nuclear force are connected.","source":"https://bas.org.bd/index.php/fellow-details/103"},
  {"date":"02-02","group":"Science days","year":0,"title":"World Wetlands Day","description":"How do Bangladesh’s haors change between the dry season and the monsoon?","source":"https://www.un.org/en/observances/world-wetlands-day/background"},
  {"date":"02-11","group":"Science days","year":0,"title":"Women and Girls in Science","description":"Explore the work of women in research and the barriers to entering science.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"02-11","group":"Space","year":2016,"title":"Gravitational waves announced","description":"The LIGO collaboration announced that it had heard the signal from two merging black holes.","source":"https://www.ligo.caltech.edu/page/press-release-gw150914?highlight=GW150914"},
  {"date":"03-04","group":"Science days","year":0,"title":"World Engineering Day","description":"Choose a flood-prone neighbourhood and sketch a drainage system for it.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"03-14","group":"People","year":1879,"title":"Albert Einstein","description":"Einstein’s general relativity describes gravity through the geometry of spacetime.","source":"https://www.britannica.com/biography/Albert-Einstein"},
  {"date":"03-14","group":"Science days","year":0,"title":"International Day of Mathematics","description":"Pi Day takes its name from the first three digits of π. Measure a few circles and estimate the ratio yourself.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"03-21","group":"Science days","year":0,"title":"World Day for Glaciers","description":"How do changing Himalayan glaciers affect rivers downstream?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"03-22","group":"Science days","year":0,"title":"World Water Day","description":"Follow the path of drinking water from its source to a tap in Dhaka.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"03-23","group":"People","year":1882,"title":"Emmy Noether","description":"Her theorem explains why continuous symmetries in physical laws give rise to conservation laws.","source":"https://www.aps.org/apsnews/2013/03/this-month-in-physics-history"},
  {"date":"04-03","group":"People","year":1929,"title":"Fazlur Rahman Khan","description":"Born in Dhaka, Khan pioneered structural systems that allowed skyscrapers to grow taller.","source":"https://en.banglapedia.org/index.php/Khan%2C_Fazlur_Rahman1"},
  {"date":"04-10","group":"Space","year":2019,"title":"First black hole image released","description":"The Event Horizon Telescope revealed the shadow of the enormous black hole at the centre of M87.","source":"https://science.nasa.gov/resource/first-image-of-a-black-hole/"},
  {"date":"04-12","group":"Space","year":1961,"title":"First human in space","description":"Yuri Gagarin orbited Earth aboard Vostok 1.","source":"https://science.nasa.gov/resource/yuri-gagarin-first-human-in-space/"},
  {"date":"04-22","group":"Science days","year":0,"title":"Earth Day","description":"Map the difference between tree cover and paved ground around the college.","source":"https://mandates.un.org/mandate/A/RES/63/278?subject=Earth"},
  {"date":"04-24","group":"Space","year":1990,"title":"Hubble launches","description":"Space Shuttle Discovery carried the Hubble Space Telescope into orbit.","source":"https://science.nasa.gov/mission/hubble/overview/hubbles-35th-anniversary/"},
  {"date":"05-11","group":"People","year":1918,"title":"Richard Feynman","description":"Feynman diagrams let physicists draw the interactions of particles.","source":"https://home.nps.gov/people/manhattan-project-scientists-richard-p-feynman.htm"},
  {"date":"05-12","group":"Space","year":2022,"title":"Our galaxy’s black hole","description":"The Event Horizon Telescope team unveiled the first image of Sagittarius A* in the Milky Way.","source":"https://www.nasa.gov/image-article/sagittarius-nasa-telescopes-support-event-horizon-telescope-studying-milky-ways-black-hole/"},
  {"date":"05-16","group":"Science days","year":0,"title":"International Day of Light","description":"Why does a prism separate sunlight into colours?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"05-20","group":"Science days","year":0,"title":"World Metrology Day","description":"How do scientists thousands of kilometres apart agree on the length of a metre?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"05-22","group":"Science days","year":0,"title":"International Day for Biological Diversity","description":"Identify the different species of trees on one stretch of campus.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"06-05","group":"Science days","year":0,"title":"World Environment Day","description":"Compare the local temperature in shade and direct sun at the same hour.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"06-08","group":"Science days","year":0,"title":"World Oceans Day","description":"Trace a plastic bottle’s possible journey from a city drain to the Bay of Bengal.","source":"https://www.un.org/en/observances/world-oceans-day"},
  {"date":"06-17","group":"Science days","year":0,"title":"Desertification and Drought Day","description":"What happens to the soil when vegetation disappears?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"06-30","group":"Space","year":0,"title":"International Asteroid Day","description":"How could an observatory tell whether a moving point of light is heading towards Earth?","source":"https://www.un.org/en/observances/asteroid-day"},
  {"date":"07-04","group":"Space","year":1054,"title":"The guest star in Taurus","description":"Chinese observers reported the supernova whose debris we now see as the Crab Nebula.","source":"https://science.nasa.gov/image-article/apod-2025-august-8-dawn-of-the-crab/"},
  {"date":"07-20","group":"Space","year":1969,"title":"Apollo 11 lands on the Moon","description":"The lunar module Eagle landed in the Sea of Tranquility.","source":"https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/"},
  {"date":"07-23","group":"People","year":1928,"title":"Vera Rubin","description":"Her measurements of galaxy rotation helped build the case for dark matter.","source":"https://www.pas.va/en/academicians/deceased/rubin.html"},
  {"date":"07-25","group":"People","year":1920,"title":"Rosalind Franklin","description":"Her X-ray diffraction work provided crucial evidence about the structure of DNA.","source":"https://cst.princeton.edu/people/rosalind-franklin"},
  {"date":"07-26","group":"Science days","year":0,"title":"Mangrove conservation day","description":"Study how the Sundarbans protect coastal communities from storms.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"08-20","group":"Space","year":1977,"title":"Voyager 2 launches","description":"The first Voyager to leave Earth went on to visit the four giant planets.","source":"https://science.nasa.gov/specials/apps/voyager-vital-signs/table/"},
  {"date":"08-26","group":"People","year":1918,"title":"Katherine Johnson","description":"Johnson’s mathematics helped NASA calculate paths for crewed spaceflight.","source":"https://science.nasa.gov/people/katherine-johnson/"},
  {"date":"09-05","group":"Space","year":1977,"title":"Voyager 1 launches","description":"Voyager 1 followed its twin into space and headed towards Jupiter and Saturn.","source":"https://science.nasa.gov/specials/apps/voyager-vital-signs/table/"},
  {"date":"09-13","group":"Science days","year":0,"title":"International Day for Caves and Karst","description":"Explore how slightly acidic water carves caves in limestone.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"09-14","group":"Space","year":2015,"title":"First gravitational waves detected","description":"Both LIGO instruments recorded the same brief signal from a black hole merger.","source":"https://www.ligo.caltech.edu/page/press-release-gw150914?highlight=GW150914"},
  {"date":"09-18","group":"NDSC","year":1955,"title":"Notre Dame Science Club begins","description":"Fr. Richard William Timm, C.S.C., inaugurated the club with 19 students at Notre Dame College, Dhaka.","source":"/about"},
  {"date":"10-04","group":"Space","year":1957,"title":"Sputnik 1 enters orbit","description":"The first artificial satellite marked the beginning of the Space Age. World Space Week starts on this anniversary.","source":"https://www.un.org/en/node/101660"},
  {"date":"10-06","group":"People","year":1893,"title":"Meghnad Saha","description":"Born near Dhaka, Saha connected the temperatures of stars to the spectral lines they produce.","source":"https://www.ipr.res.in/outreach/documents/Science%20kit%20english%20booklet.pdf#page=48"},
  {"date":"10-06","group":"Science days","year":0,"title":"International Geodiversity Day","description":"Look for evidence of how river sediment shapes the Bengal Delta.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"10-07","group":"People","year":1885,"title":"Niels Bohr","description":"Bohr’s model of the atom used distinct energy levels to explain the hydrogen spectrum.","source":"https://mathshistory.st-andrews.ac.uk/BEA/bohr_niels_bea.pdf#page=1"},
  {"date":"10-13","group":"Science days","year":0,"title":"Disaster risk reduction day","description":"What can a sensor network tell us about a river before it floods?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"10-19","group":"People","year":1910,"title":"Subrahmanyan Chandrasekhar","description":"He calculated the upper mass limit for a stable white dwarf star.","source":"https://www.britannica.com/biography/Subrahmanyan-Chandrasekhar"},
  {"date":"11-03","group":"Science days","year":0,"title":"Biosphere reserves day","description":"Consider how research, conservation and local livelihoods can share one landscape.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"11-07","group":"People","year":1867,"title":"Marie Curie","description":"Curie’s research on radioactivity led to the discovery of polonium and radium with Pierre Curie.","source":"https://www.umcs.pl/en/biography%2C12285.htm"},
  {"date":"11-07","group":"People","year":1888,"title":"C. V. Raman","description":"Raman showed that scattered light can change its wavelength through interactions with molecules.","source":"https://catalogues.royalsociety.org/CalmView/Record.aspx?id=NA8006&src=CalmView.Persons"},
  {"date":"11-10","group":"Science days","year":0,"title":"World Science Day for Peace and Development","description":"What would you investigate to improve life in your community?","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"11-27","group":"Science days","year":0,"title":"Science engagement day","description":"Invite someone outside your subject to question the assumptions behind a project.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"11-30","group":"People","year":1858,"title":"Jagadish Chandra Bose","description":"Bose studied electromagnetic waves and developed instruments for measuring responses in plants.","source":"https://en.banglapedia.org/index.php?redirect=no&title=Bose%2C_Sir_Jagadish_Chandra"},
  {"date":"12-02","group":"Science days","year":0,"title":"World Futures Day","description":"Imagine a future for Dhaka’s public transport and list the evidence needed to assess it.","source":"https://www.unesco.org/en/sciences/days"},
  {"date":"12-05","group":"Science days","year":0,"title":"World Soil Day","description":"How does soil structure affect the amount of water it can hold?","source":"https://www.fao.org/world-soil-day"},
  {"date":"12-25","group":"Space","year":2021,"title":"James Webb Space Telescope launches","description":"An Ariane 5 rocket carried the infrared observatory into space from French Guiana.","source":"https://science.nasa.gov/mission/webb/launch/"}
];

export function dhakaDate(now=new Date()) {
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",month:"2-digit",day:"2-digit"}).formatToParts(now);
  return parts.find(p=>p.type==="month")!.value+"-"+parts.find(p=>p.type==="day")!.value;
}

export function findDates(rows:Entry[],month:string,group:string,query:string,today:string) {
  const result=rows.filter(r=>(month==="next" || r.date.startsWith(month)) && (!group||group===r.group)
    && (r.title+" "+r.year+" "+r.date+" "+r.description).toLowerCase().includes(query.toLowerCase().trim()));
  return result.sort((a,b)=>{
    const rank=(d:string)=>(month==="next" && d<today?"1":"0")+d;
    return rank(a.date).localeCompare(rank(b.date));
  });
}
