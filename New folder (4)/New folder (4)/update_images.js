const fs = require('fs');
const path = require('path');

const dataFile = path.join(__dirname, 'data.js');
let content = fs.readFileSync(dataFile, 'utf8');

const match = content.match(/const\s+hospitalsDb\s*=\s*(\[[\s\S]*?\]);\s*$/m);
if (!match) {
  console.error("Could not find hospitalsDb in data.js");
  process.exit(1);
}

let hospitals = eval(match[1]);

const imagesDir = path.join(__dirname, 'images', 'hospital');
const availableImages = fs.readdirSync(imagesDir);

hospitals.forEach(hosp => {
  let matchedImage = null;
  const nameLower = hosp.name.toLowerCase();

  // Very specific IDs
  if (hosp.id === 'hosp-35') matchedImage = 'Apollo Specialty Hospital (OMR).jpeg';
  else if (hosp.id === 'hosp-1') matchedImage = 'Apollo Specialty Hospital (Teynampet).jpeg'; 
  else if (hosp.id === 'hosp-24') matchedImage = 'apollo children hospital.jpeg';
  else if (hosp.id === 'hosp-28') matchedImage = 'apollo womens hospital.jpeg';
  else if (hosp.id === 'hosp-15') matchedImage = 'Chettinad Dental College Hospital.jpeg';
  else if (hosp.id === 'hosp-20') matchedImage = 'Dr Agarwals Eye Hospital.jpeg';
  else if (hosp.id === 'hosp-36') matchedImage = 'Government Royapettah Hospital.jpeg';
  else if (hosp.id === 'hosp-18') matchedImage = 'Government Stanley Medical College Hospital.jpeg';
  else if (hosp.id === 'hosp-14') matchedImage = 'Ragas Dental College Hospital.jpeg';
  else if (hosp.id === 'hosp-19') matchedImage = 'Sankara Nethralaya.jpeg';
  else if (hosp.id === 'hosp-11') matchedImage = 'Saveetha Dental Hospital.jpeg';
  else if (hosp.id === 'hosp-13' || hosp.id === 'hosp-8') matchedImage = 'Sri Ramachandra  Hospital.jpeg';
  else if (hosp.id === 'hosp-21') matchedImage = 'Vasan Eye Care.jpeg';
  else if (hosp.id === 'hosp-22') matchedImage = 'Government Kilpauk Medical College Hospital.jpeg'; // Prefer new specific one
  else if (hosp.id === 'hosp-2') matchedImage = 'mgm healthcare.jpeg';
  else if (hosp.id === 'hosp-3') matchedImage = 'mgm malar.jpeg';
  
  // Broad text matching
  else if (nameLower.includes('vanagaram')) matchedImage = 'Apollo Specialty Hospital (Vanagaram).jpeg';
  else if (nameLower.includes('billroth')) matchedImage = 'bilroth .jpeg';
  else if (nameLower.includes('cancer institute')) matchedImage = 'cancer institue of adyar.jpeg';
  else if (nameLower.includes('cloudnine')) matchedImage = 'cloudenine.jpeg';
  else if (nameLower.includes('gleneagles')) matchedImage = 'gleneagles.jpeg';
  else if (nameLower.includes('child health')) matchedImage = 'institue of child health.jpeg';
  else if (nameLower.includes('kasturba gandhi')) matchedImage = 'Kasturba Gandhi Hospital.jpeg';
  else if (nameLower.includes('kauvery')) matchedImage = 'kaveury hos[ital.jpeg';
  else if (nameLower.includes('miot')) matchedImage = 'miot international.jpeg';
  else if (nameLower.includes('rajiv gandhi')) matchedImage = 'rajivi ghandhi.jpeg';
  else if (nameLower.includes('sims')) matchedImage = 'sims.jpeg';
  else if (nameLower.includes('tamil nadu government multi')) matchedImage = 'tn multi super speciality.jpeg';
  else if (nameLower.includes('thoracic medicine')) matchedImage = 'Government Hospital for Thoracic Medicine.jpeg';
  else if (nameLower.includes('mental health')) matchedImage = 'Institute of Mental Health kilpauk.jpeg';
  else if (nameLower.includes('kalaignar centenary')) matchedImage = 'Kalaignar Centenary Super Speciality Hospital.jpeg';
  else if (nameLower.includes('prashanth')) matchedImage = 'Prashanth hospital.jpeg';
  else if (nameLower.includes('mehta')) matchedImage = 'dr mehta hospitals.jpeg';
  else if (nameLower.includes('kanchi kamakoti')) matchedImage = 'kanchi kamakoti child trust.jpeg';
  else if (nameLower.includes('rainbow children')) matchedImage = 'rainbow children.jpeg';
  else if (nameLower.includes('vs hospitals') || nameLower.includes('vs hospital')) matchedImage = 'vs hospital.jpeg';

  if (matchedImage && availableImages.includes(matchedImage)) {
    hosp.image = `images/hospital/${matchedImage}`;
  } else {
    // If there is an existing image, check if it still exists
    if (hosp.image) {
      const imgFileName = path.basename(hosp.image);
      if (!availableImages.includes(imgFileName)) {
        delete hosp.image; // Remove broken image link
      }
    }
  }
});

const newContent = `const hospitalsDb = ${JSON.stringify(hospitals, null, 2)};\n`;
fs.writeFileSync(dataFile, newContent, 'utf8');
console.log("Updated data.js with new images successfully!");
