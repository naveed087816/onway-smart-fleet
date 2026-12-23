export const formatTimeAgo = (seconds, lang) => {
  if (seconds < 60) {
    return lang === "ur" ? `${seconds} سیکنڈ پہلے` : `${seconds} secs ago`;
  }
  const mins = Math.floor(seconds / 60);
  return lang === "ur" ? `${mins} منٹ پہلے` : `${mins} min${mins > 1 ? "s" : ""} ago`;
};

export const speakVehicleStatus = (vehicle, lang = "ur", onStart, onEnd) => {
  if (!("speechSynthesis" in window)) {
    alert("Sorry, your browser does not support voice output.");
    return;
  }

  window.speechSynthesis.cancel();

  let statusSentenceUr = "";
  let statusSentenceEn = "";

  if (vehicle.status === "moving") {
    statusSentenceUr = `aur ${vehicle.speed} kilometer fi ghanta ki speed se chal rahi hai`;
    statusSentenceEn = `and is moving at ${vehicle.speed} kilometers per hour`;
  } else if (vehicle.status === "idle") {
    statusSentenceUr = "aur start halat mein khari hai";
    statusSentenceEn = "and is currently idling";
  } else {
    statusSentenceUr = "aur band halat mein park hai";
    statusSentenceEn = "and is currently parked";
  }

  const timeTextEn =
    vehicle.secondsAgo < 60
      ? `${vehicle.secondsAgo} seconds ago`
      : `${Math.floor(vehicle.secondsAgo / 60)} minutes ago`;

  const timeTextUr =
    vehicle.secondsAgo < 60
      ? `${vehicle.secondsAgo} second pehle`
      : `${Math.floor(vehicle.secondsAgo / 60)} minute pehle`;

  const fuel = vehicle.fuelLevel ?? 75;

  const speechText =
    lang === "ur"
      ? `Gaari number ${vehicle.plate}, abhi ${vehicle.voiceLocation} par hai, ${statusSentenceUr}. Fuel ${fuel} feesad hai. Aakhri update ${timeTextUr} hui.`
      : `Vehicle ${vehicle.plate} is currently at ${vehicle.locationEn}, ${statusSentenceEn}. Fuel is at ${fuel} percent. Last updated ${timeTextEn}.`;

  const utterance = new SpeechSynthesisUtterance(speechText);
  utterance.lang = lang === "ur" ? "ur-PK" : "en-US";
  utterance.rate = 0.92;
  utterance.pitch = 1.0;

  if (onStart) utterance.onstart = onStart;
  if (onEnd) utterance.onend = onEnd;
  utterance.onerror = () => {
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
};

export const speakAllSummary = (vehicles, lang = "ur") => {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const moving = vehicles.filter((v) => v.status === "moving").length;
  const parked = vehicles.filter((v) => v.status === "parked").length;
  const idle = vehicles.filter((v) => v.status === "idle").length;

  const text =
    lang === "ur"
      ? `Aap ki kul ${vehicles.length} gaariyan hain. Jin mein se ${moving} chal rahi hain, ${idle} start khari hain, aur ${parked} park hain.`
      : `You have ${vehicles.length} total vehicles. ${moving} are moving, ${idle} are idling, and ${parked} are parked.`;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "ur" ? "ur-PK" : "en-US";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
};

// Phase 2: Automated Smart Alert Warning (Over-Speed & Low Fuel)
export const speakAlertWarning = (speechText, lang = "ur") => {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(speechText);
  utterance.lang = lang === "ur" ? "ur-PK" : "en-US";
  utterance.rate = 0.95;
  utterance.pitch = 1.05;
  window.speechSynthesis.speak(utterance);
};