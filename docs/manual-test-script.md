# Manual Test Script — Field & Edge-Case Scenarios

## 1. Noisy Coach Scenario (80+ dB Ambient)
1. Pair Bluetooth earbuds or bone-conduction headset.
2. Open **Settings** -> enable **Bone-conduction Mono & Mid-EQ** and set **Mic Sensitivity** to `0.7`.
3. Play background train/crowd noise (~80 dB) and press the earbud media button.
4. Speak: *"Vanaz to Swargate"*.
5. **Expected**: Audio ducks music, recognizes query on-device (`On-device recognition` chip visible), speaks `< 12` words (*"8 stops, 24 minutes, fare 30 rupees."*), and displays the editable text + route card.
6. Speak: *"Slower"* -> **Expected**: Speech rate decreases and confirms *"Speaking slower."*

## 2. Underground Tunnel / Zero-Signal Scenario (Shivajinagar -> Swargate)
1. Enable Airplane Mode on the device (or block network in DevTools for Web PWA).
2. Open **Voice Home** or **Commuter Web App** and query *"Shivajinagar to Swargate"*.
3. **Expected**: Route and ₹30 fare compute in `< 300 ms` from local Room / IndexedDB cache without blocking on LLM.
4. Start **Trip Mode** -> tap **I Boarded** -> tap **Next Stop** until 2 stops remain.
5. **Expected**: Banner shows `Underground: Timetable Mode` and announces *"Approaching Swargate in 2 stops."*

## 3. Marathi Speech & TTS Fallback Scenario
1. Switch language to **मराठी (MR)** in Settings.
2. Speak or enter *"स्वारगेट"* or *"वनाज ते स्वारगेट"*.
3. **Expected**: `StationMatcher` resolves `stn-swargate` / `stn-vanaz`; `ResponseComposer` responds in Marathi.
4. If device lacks a Marathi TTS voice pack, **Expected**: `TtsPlayer` falls back to Hindi/English and surfaces the notice *"Marathi TTS voice unavailable; using ..."*.
