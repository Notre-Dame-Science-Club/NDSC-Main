import type { Scene } from "@/lib/observatory";
export const observations: Record<Scene, {name:string; status:string; question:string; answer:string; url:string}> = {
  saturn: {name:"Saturn", status:"Observed · Planetary science", question:"How thin are Saturn’s rings?",
    answer:"The main rings can be just ten metres thick. From far away the ice looks like a solid disc. Up close, each fragment follows its own orbit.",
    url:"https://science.nasa.gov/saturn/facts/"},
  "black-hole": {name:"Black hole", status:"Observed · Gravity", question:"How do you photograph darkness?",
    answer:"Hot gas surrounding a black hole gives off light. In 2019 the Event Horizon Telescope team revealed a ring around the dark shadow of the black hole in galaxy M87.",
    url:"https://science.nasa.gov/resource/first-image-of-a-black-hole/"},
  supernova: {name:"Supernova", status:"Observed · Stellar evolution", question:"What remains after a star explodes?",
    answer:"In July 1054, astronomers recorded a bright new point of light. At that spot in Taurus, the expanding threads of the Crab Nebula surround a spinning neutron star.",
    url:"https://science.nasa.gov/image-article/apod-2025-august-8-dawn-of-the-crab/"},
  universe: {name:"Universe", status:"Observed · Cosmology", question:"Why does distant light turn red?",
    answer:"As the universe expands, light travelling through it stretches to longer wavelengths. Astronomers measure this redshift to trace how the cosmos has changed over 13.8 billion years.",
    url:"https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-cosmological-redshift/"},
  wormhole: {name:"Wormhole", status:"Theoretical · General relativity", question:"Could two distant places share a shortcut?",
    answer:"Some solutions to Einstein’s equations connect separate regions of spacetime. Nobody has observed a wormhole. Keeping one open for a traveller presents a separate, unsolved problem.",
    url:"https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_sp_sl.html"},
  multiverse: {name:"Multiverse", status:"Speculative · Cosmology", question:"Is our universe the only one?",
    answer:"Some cosmological models allow other universes with different physical conditions. There is no confirmed observation of another universe. The bubbles here are one way to picture that idea.",
    url:"https://science.nasa.gov/image-article/apod-2006-march-1-multiverses-do-other-universes-exist/"}
};
