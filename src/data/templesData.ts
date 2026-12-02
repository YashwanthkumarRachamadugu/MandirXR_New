export interface TempleData {
  id: string;
  name: string;
  state: string;
  region: "North" | "South" | "East" | "West";
  location: string;
  image: string;
  model: string;
  restoration: {
    before: string;
    after: string;
    beforeYear: string;
    afterYear: string;
    text: string;
    beforeLabel: string;
    afterLabel: string;
    details: string[];
  };
}

export const templesData: Record<string, TempleData> = {
  // --- NORTH INDIA ---
  ram: {
    id: "ram",
    name: "Ram Mandir",
    state: "Uttar Pradesh",
    region: "North",
    location: "Ayodhya",
    image: "/images/restoration/ram-after.png",
    model: "/models/RamMandir.glb",
    restoration: {
      before: "/images/restoration/ram-before.png",
      after: "/images/restoration/ram-after.png",
      beforeYear: "1992",
      afterYear: "2024",
      text: "Restoration and magnificent revival of the Nagara-style architecture in Ayodhya.",
      beforeLabel: "Historical Precinct",
      afterLabel: "Restored Grandeur",
      details: ["Material: Pink Sandstone", "Style: Nagara", "Built: 2024 (Inaugurated)"]
    }
  },
  kashi_vishwanath: {
    id: "kashi_vishwanath",
    name: "Kashi Vishwanath Temple",
    state: "Uttar Pradesh",
    region: "North",
    location: "Varanasi",
    image: "/images/restoration/kashi-corridor.png",
    model: "/models/RamMandir.glb",
    restoration: {
      before: "/images/restoration/kashi-old.png",
      after: "/images/restoration/kashi-corridor.png",
      beforeYear: "1925",
      afterYear: "2024",
      text: "The massive sacred corridor expansion connecting the ancient temple to the holy Ganga Ghats.",
      beforeLabel: "Congested Alley",
      afterLabel: "Modern Grand Corridor",
      details: ["Area: 5 Lakh sq.ft", "Opened: 2021", "Significance: Holy Jyotirlinga"]
    }
  },
  kedarnath: {
    id: "kedarnath",
    name: "Kedarnath Temple",
    state: "Uttarakhand",
    region: "North",
    location: "Rudraprayag",
    image: "/images/restoration/kedarnath-now.png",
    model: "/models/kedarnathtemple.glb",
    restoration: {
      before: "/images/restoration/kedarnath-2013.png",
      after: "/images/restoration/kedarnath-now.png",
      beforeYear: "2013",
      afterYear: "2024",
      text: "Surviving the catastrophic 2013 Himalayan flash floods and subsequent grand precinct redevelopment.",
      beforeLabel: "Post-Flood Aftermath",
      afterLabel: "Rebuilt Sacred Plaza",
      details: ["Altitude: 3,583m", "Material: Massive Interlocking Granite Slabs", "Era: 8th Century"]
    }
  },

  // --- SOUTH INDIA ---
  tirupati_balaji: {
    id: "tirupati_balaji",
    name: "Tirupati Balaji Temple",
    state: "Andhra Pradesh",
    region: "South",
    location: "Tirumala",
    image: "/images/restoration/tirupati-gold.png",
    model: "/models/BirlaMandir.glb",
    restoration: {
      before: "/images/restoration/tirupati-old.jpeg",
      after: "/images/restoration/tirupati-gold.png",
      beforeYear: "1938",
      afterYear: "2024",
      text: "Preservation and continuous gilding of the sacred Ananda Nilayam (Golden Dome).",
      beforeLabel: "Traditional Facade",
      afterLabel: "Gold Gilded Vimana",
      details: ["Style: Dravidian", "Deity: Lord Venkateswara", "Sacred Hill: Seshachalam"]
    }
  },
  meenakshi: {
    id: "meenakshi",
    name: "Meenakshi Amman Temple",
    state: "Tamil Nadu",
    region: "South",
    location: "Madurai",
    image: "/images/restoration/meenakshi-bright.png",
    model: "/models/meenakshi.glb",
    restoration: {
      before: "/images/restoration/meenakshi-faded.png",
      after: "/images/restoration/meenakshi-bright.png",
      beforeYear: "1890",
      afterYear: "2024",
      text: "Vibrant polychrome restoration and preservation of the 14 iconic multi-colored Gopurams.",
      beforeLabel: "Faded Ancient Stucco",
      afterLabel: "Polychrome Stucco Glory",
      details: ["Sculptures: 33,000+", "Gopurams: 14 Towers", "River: Vaigai"]
    }
  },
  padmanabhaswamy: {
    id: "padmanabhaswamy",
    name: "Padmanabhaswamy Temple",
    state: "Kerala",
    region: "South",
    location: "Thiruvananthapuram",
    image: "/images/restoration/padmanabha-clean.png",
    model: "/models/BirlaMandir.glb",
    restoration: {
      before: "/images/restoration/padmanabha-old.png",
      after: "/images/restoration/padmanabha-clean.png",
      beforeYear: "1924",
      afterYear: "2024",
      text: "Chemical cleansing and preservation of the 7-tier stone Gopuram and the sacred temple pond.",
      beforeLabel: "Weathered Granite",
      afterLabel: "Pristine Restored Facade",
      details: ["Style: Chera / Dravidian Fusion", "Deity: Lord Anantha Padmanabha", "Famous: World's Richest Temple"]
    }
  },

  // --- WEST INDIA ---
  somnath: {
    id: "somnath",
    name: "Somnath Mandir",
    state: "Gujarat",
    region: "West",
    location: "Prabhas Patan",
    image: "/images/restoration/somnath-final.png",
    model: "/models/RamMandir.glb",
    restoration: {
      before: "/images/restoration/somnath-ruins.png",
      after: "/images/restoration/somnath-final.png",
      beforeYear: "1895",
      afterYear: "2024",
      text: "The post-independence reconstruction in authentic Solanki / Maru-Gurjara architectural style.",
      beforeLabel: "Historical Ruins",
      afterLabel: "Resurrected Shrine",
      details: ["First Jyotirlinga of Lord Shiva", "Style: Maru-Gurjara", "Location: Arabian Sea Front"]
    }
  },
  shirdi_sai: {
    id: "shirdi_sai",
    name: "Shirdi Sai Baba Temple",
    state: "Maharashtra",
    region: "West",
    location: "Shirdi",
    image: "/images/restoration/shirdi-gold.png",
    model: "/models/BirlaMandir.glb",
    restoration: {
      before: "/images/restoration/shirdi-samadhi-old.png",
      after: "/images/restoration/shirdi-gold.png",
      beforeYear: "1915",
      afterYear: "2024",
      text: "Modernization of the Samadhi Mandir with ornate gold-gilded interiors and marble throne.",
      beforeLabel: "Simple Historical Mandir",
      afterLabel: "Gold Throne & Marble Hall",
      details: ["Saint: Shri Sai Baba", "Pilgrims: Millions Annually", "Material: Italian Marble and 22K Gold"]
    }
  },

  // --- EAST INDIA ---
  jagannath: {
    id: "jagannath",
    name: "Jagannath Temple",
    state: "Odisha",
    region: "East",
    location: "Puri",
    image: "/images/restoration/jagannath-exposed.png",
    model: "/models/RamMandir.glb",
    restoration: {
      before: "/images/restoration/jagannath-plastered.png",
      after: "/images/restoration/jagannath-exposed.png",
      beforeYear: "1857",
      afterYear: "2024",
      text: "Delicate removal of centuries-old British lime plaster by ASI to reveal original 12th-century Kalinga stone carvings.",
      beforeLabel: "Plastered Whitewash",
      afterLabel: "Exposed Original Stone",
      details: ["Era: 12th Century King Anantavarman", "Event: World-Famous Rath Yatra", "Top: Sacred Nilachakra"]
    }
  }
};
