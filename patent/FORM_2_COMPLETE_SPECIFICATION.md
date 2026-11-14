# GOVERNMENT OF INDIA | THE PATENT OFFICE
## FORM 2: COMPLETE SPECIFICATION
**(See Section 10 and Rule 13 of the Patents Act, 1970 & The Patents Rules, 2003)**

---

### 1. TITLE OF THE INVENTION
**A SYSTEM AND COMPUTER-IMPLEMENTED METHOD FOR DYNAMIC MULTI-MODAL TRAVEL ITINERARY GENERATION WITH PHYSIOLOGICAL EXERTION PACING AND SHADOW-STATE ENVIRONMENTAL RESILIENCE**

---

### 2. APPLICANT(S) & INVENTOR(S) DETAILS

| S.No. | Name of Inventor | Nationality | Address |
| :--- | :--- | :--- | :--- |
| 1. | **Churnika Chaudhari** | Indian | Department of Information Technology, Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Eastern Express Highway, Near Everard Nagar, Sion-Chunabhatti, Mumbai – 400022, Maharashtra, India. |
| 2. | **Yash Shingan** | Indian | Department of Information Technology, Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Eastern Express Highway, Near Everard Nagar, Sion-Chunabhatti, Mumbai – 400022, Maharashtra, India. |
| 3. | **Sajid Pathan** | Indian | Department of Information Technology, Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Eastern Express Highway, Near Everard Nagar, Sion-Chunabhatti, Mumbai – 400022, Maharashtra, India. |
| 4. | **Omkar Shinde** | Indian | Department of Information Technology, Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Eastern Express Highway, Near Everard Nagar, Sion-Chunabhatti, Mumbai – 400022, Maharashtra, India. |
| 5. | **Dr. Kavita Wagh** (Supervisor / Mentor) | Indian | Department of Information Technology, Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Eastern Express Highway, Near Everard Nagar, Sion-Chunabhatti, Mumbai – 400022, Maharashtra, India. |

---

### 3. PREAMBLE TO THE DESCRIPTION

#### COMPLETE SPECIFICATION
The following specification particularly describes the invention and the manner in which it is to be performed:

---

### 4. FIELD OF THE INVENTION
The present invention relates generally to the technical fields of computer-implemented geographic navigation systems, distributed data processing, automated combinatorial graph optimization, and real-time human-computer interfaces. More specifically, the present invention relates to an autonomous, distributed computing system and method that synthesizes physical biological fatigue metrics, circadian meal windows, and real-time meteorological disruptions into a non-destructive dual-state (Digital Twin) combinatorial route optimization architecture governed by full-duplex multimodal speech interaction.

---

### 5. BACKGROUND OF THE INVENTION AND LIMITATIONS OF PRIOR ART

In contemporary digital travel planning and smart tourism platforms, conventional systems—such as Google Travel, TripAdvisor, Wanderlog, and TripIt—suffer from several critical technological limitations:

1. **Absence of Biological and Physiological Exertion Pacing in Spatial Optimization:**
   Conventional Traveling Salesperson Problem (TSP) or Vehicle Routing Problem (VRP) algorithms deployed in commercial map services optimize purely for minimal Euclidean distance, shortest transit time, or vehicular road network geometry. They treat human travelers as frictionless, tireless kinematic bodies. Consequently, when an itinerary incorporates strenuous physical activities (such as mountain treks, historic hill fortress climbs, or extended walking tours exceeding 2–3 hours), traditional systems naively schedule subsequent cultural or commercial stops immediately thereafter. This results in severe traveler exhaustion, schedule breakdown, and cognitive overload. Prior systems fail to model the non-linear human physiological fatigue factor ($T_{\text{fatigue}}$) or adapt schedule dwell times dynamically based on elevation, terrain topology, and cumulative exertion.

2. **Destructive Client-Side State Mutations during Circumstantial Replanning:**
   When unpredictable disruptions occur—such as flash monsoon rainfall, extreme temperature spikes, or schedule delays—existing systems either force the user to re-run the entire planning pipeline from scratch (which wipes out custom-curated stops and personal preferences) or require manual, tedious micro-adjustments. Conventional architectures lack a transactional, non-destructive simulation mechanism that maintains an active validated itinerary while simultaneously maintaining an isolated "shadow-state" (Digital Twin) in local volatile memory to execute multi-variable "what-if" simulations without risking permanent itinerary corruption.

3. **Half-Duplex Audio Bottlenecks in Hands-Free Voice Assistants:**
   Conventional mobile travel voice interfaces function in rigid, half-duplex, turn-taking modes. When the synthetic text-to-speech (TTS) engine is actively vocalizing directions or itinerary summaries, the acoustic input recognition thread is typically disabled or blinded to prevent audio feedback loop echo. If the traveler attempts to interrupt ("barge-in"), state changes, or issues immediate stops ("stop", "wait", "change day 1 to 6 hours"), traditional systems either fail to detect the utterance or misinterpret the user's speech, leading to erroneous actions such as misidentifying natural speech filler words (e.g., "like", "about") as foreign city geocoding requests.

4. **Proprietary Commercial Bias and Monetized Data Distortion:**
   Existing platforms rely on closed, pay-per-call proprietary map APIs (e.g., Google Places API) and heavily monetized ad bidding systems. Recommendations are systematically skewed toward high-bidding commercial chains rather than authentic cultural micro-experiences, hidden heritage landmarks, and community-hosted artisanal workshops. Furthermore, if open data sources are polled, existing collectors lack distributed, fault-tolerant circuit breakers, causing systemic app freezing when individual public nodes degrade.

Therefore, an urgent technological need exists for an integrated, hardware-efficient, computer-implemented system that reconciles non-linear biological pacing, non-destructive dual-state shadow simulations, full-duplex interruptible voice loops, and resilient federated data ingestion.

---

### 6. OBJECTS OF THE INVENTION

The primary technical objects of the present invention are:

1. To provide a computer-implemented combinatorial route optimization engine that integrates a non-linear human biological fatigue pacing function ($T_{\text{fatigue}}$) to dynamically interlock recovery buffers and circadian meal target windows ($\mathcal{W}_{\text{breakfast}}, \mathcal{W}_{\text{lunch}}, \mathcal{W}_{\text{dinner}}$) into a 2-Opt spatial tour without inter-day place repetition.
2. To provide a non-destructive Digital Twin shadow state memory architecture that facilitates real-time deterministic what-if meteorological and delay simulations without mutating active itinerary state variables.
3. To provide a full-duplex, low-latency client-side multimodal voice interaction system capable of continuous acoustic wake-word spotting and real-time linguistic barge-in pre-emption during active neural speech synthesis.
4. To provide a fault-tolerant federated data ingestion pipeline operating across 13 diverse open-data endpoints with automated circuit breakers, token-normalized spatial deduplication, and community signal ranking devoid of advertising bias.
5. To provide an automated AI-driven community host moderation pipeline that enforces phone regex validity, spatial bounding box validation, and pricing outlier isolation for decentralized travel experiences.

---

### 7. SUMMARY OF THE INVENTION

The present invention discloses a system and computer-implemented method for real-time autonomous hyper-local travel itinerary generation and resilient execution. 

In accordance with an embodiment of the present invention, the system comprises a client-side execution environment operating on a computing device, coupled over a network to an asynchronous application intelligence tier and a distributed open-data persistence tier.

The system incorporates a **Biological Fatigue and Elevation Pacing Engine** configured to evaluate topological terrain attributes, elevation changes, and dwell durations ($d_i$) of geographic points of interest (POIs). When a high-exertion activity is detected ($d_i \ge 180\text{ min}$ or classified as trek/hike/fortress), the engine automatically injects a non-linear temporal recovery buffer ($T_{\text{fatigue}} \ge 45\text{ min}$) and clamps maximum daily physical exertion to prevent human exhaustion, while harmonically slotting meal anchors across fixed circadian windows without duplicating venues across multi-day itineraries.

In accordance with another aspect of the invention, the system maintains a dual-layer client-side reactive store comprising an **Active Itinerary State Machine** and an isolated **Digital Twin Shadow State Machine**. When environmental disruptions (e.g., precipitation rate exceeding threshold $R_{\text{rain}} \ge 15\text{ mm/hr}$) or schedule delays are simulated or detected, the shadow state dynamically executes 2-Opt local search replacements and sheltered venue substitutions in volatile memory, presenting comparative delta metrics to the user prior to transactional state commit.

In accordance with yet another aspect of the invention, the system features a **Full-Duplex Multimodal Voice Loop** configured to execute continuous wake-word spotting simultaneously with neural auditory synthesis. The engine incorporates an acoustic barge-in parser that discriminates between interruptive halt commands, natural linguistic modifiers, and acoustic filler words, immediately pausing or updating synthesis threads without computational deadlock.

---

### 8. BRIEF DESCRIPTION OF THE ACCOMPANYING DRAWINGS

The features and technical advantages of the present invention will become apparent from the following detailed description taken in conjunction with the accompanying drawings, in which:

- **Figure 1** illustrates the overall decoupled three-tier system architecture of the Roam platform, comprising the presentation tier, application intelligence tier, and distributed data persistence tier.
- **Figure 2** depicts the Level-1 Data Flow Diagram (DFD) illustrating the data flow across the NLU Query Parser, 2-Opt Route Optimizer, Biological Fatigue Scheduler, and Provider Moderation Pipeline.
- **Figure 3** illustrates the Sequence Diagram for non-destructive itinerary generation, Digital Twin shadow state adaptation, and client-side state synchronization.
- **Figure 4** is a detailed flowchart depicting the Biological Fatigue Pacing and Circadian Meal Anchor Slotting logic within the combinatorial routing loop.
- **Figure 5** illustrates the state transition diagram of the Full-Duplex Multi-Modal Voice Loop and acoustic barge-in interrupt execution.
- **Figure 6** illustrates the screenshot of the working interactive cartographic interface, 3D ambient mascot telemetry, and day-plan itinerary schedule generated by the system.

---

### 9. DETAILED DESCRIPTION OF THE PREFERRED EMBODIMENTS

Referring now to the drawings and mathematical formulations, preferred embodiments of the present invention are described in detail.

#### 1. Architectural Decomposition and System Components
Referring to **Figure 1**, the system architecture is decoupled into three interoperating tiers:
1. **Client-Side Presentation Tier:** Implemented using a reactive component framework (Next.js 16 / React 19) executing within a user terminal (smartphone, tablet, or workstation). The presentation tier hosts:
   - A keyless vector map rendering engine (**MapLibre GL**) displaying geographic coordinates, polyline routes, and cluster markers;
   - An interactive 3D WebGL ambient mascot (**Roamy**) powered by Three.js, rendering forward-vector levitation physics and banking rotations correlated with system operational states;
   - A client-side reactive state manager (**Zustand Store**) hosting both the primary active itinerary store and the isolated Digital Twin shadow state;
   - A browser-native Web Speech recognition pipeline and Edge Neural Audio playback coordinator.
2. **Asynchronous Application and Intelligence Tier:** Implemented using asynchronous microservices (FastAPI in Python 3.14 / Astral uv engine and Next.js Edge Routes) configured to execute combinatorial heuristics, NLU parsing, and multi-source scraping.
3. **Distributed Open Data and Persistence Tier:** Comprising planetary open geodata endpoints (OpenStreetMap Overpass QL, Photon geocoding, Wikidata SPARQL, GeoNames, Open-Meteo) and a serverless edge database (Turso / LibSQL).

#### 2. Mathematical Formulation of the Biological Fatigue-Paced Optimization Engine
Let a travel destination contain a set of candidate points of interest $\mathcal{P} = \{p_1, p_2, \dots, p_N\}$, where each point $p_i$ is defined by a tuple:
$$p_i = \left(\text{lat}_i, \text{lon}_i, c_i, d_i, E_i, O_i^{\text{open}}, O_i^{\text{close}}\right)$$
wherein $\text{lat}_i, \text{lon}_i$ denote geospatial coordinates, $c_i \in \mathcal{C}$ denotes category classification (food, culture, nature, market, adventure, workshop), $d_i$ denotes nominal dwell duration in minutes, $E_i \in [0, 1]$ denotes an exertion index, and $[O_i^{\text{open}}, O_i^{\text{close}}]$ denotes valid operating hours.

The total spatial travel distance between any two venues $p_i$ and $p_j$ is evaluated via the spherical great-circle Haversine metric:
$$\Delta \phi = \phi_j - \phi_i, \quad \Delta \lambda = \lambda_j - \lambda_i$$
$$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_i)\cos(\phi_j)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
$$d(p_i, p_j) = 2 \cdot R_{\text{earth}} \cdot \arctan2\left(\sqrt{a}, \sqrt{1-a}\right), \quad R_{\text{earth}} = 6371\,\text{km}$$

For an itinerary spanning $K$ days, let $D_k = (p_{k,1}, p_{k,2}, \dots, p_{k,n_k})$ represent the ordered sequence of stops on day $k \in \{1, \dots, K\}$. The combinatorial optimization problem is formulated to minimize total travel displacement and transit latency:
$$\min \sum_{k=1}^{K} \left( \sum_{j=1}^{n_k - 1} \text{Dist}(p_{k,j}, p_{k,j+1}) + \text{Dist}(A_k, p_{k,1}) \right)$$
subject to the following hard and soft constraints:

1. **Zero Multi-Day Venue Repetition:**
   $$D_k \cap D_m = \emptyset, \quad \forall k \neq m$$
2. **Cognitive and Physical Daily Capacity Limit:**
   $$|D_k| \le 7, \quad \forall k \in \{1, \dots, K\}$$
3. **Biological Fatigue Pacing Buffer Injection:**
   Human physical recovery time $T_{\text{fatigue}}(p_{k,j})$ is injected into the sequential timeline:
   $$T_{\text{fatigue}}(p_{k,j}) = \begin{cases} 
   45\,\text{min}, & \text{if } d_{k,j} \ge 180\,\text{min} \lor c_{k,j} \in \{\text{Trek}, \text{Hike}, \text{Fort}\} \\
   20\,\text{min}, & \text{if } \text{Persona} = \text{Family} \\
   10\,\text{min}, & \text{otherwise}
   \end{cases}$$
4. **Circadian Meal Anchor Alignment:**
   For each designated meal anchor $m \in \{\text{breakfast}, \text{lunch}, \text{dinner}\}$, arrival time $t_{\text{arrival}}(m)$ must fall within designated circadian physiological windows $\mathcal{W}_m$:
   $$\mathcal{W}_{\text{breakfast}} = [08:30, 09:30], \quad \mathcal{W}_{\text{lunch}} = [12:30, 14:00], \quad \mathcal{W}_{\text{dinner}} = [19:30, 21:00]$$

#### 3. 2-Opt Local Search Heuristic with $O(1)$ Delta Evaluation
The initial route on day $k$ is seeded via an anchor-projected nearest-neighbor sequence. The combinatorial engine subsequently performs iterative 2-Opt edge swaps. For any non-adjacent edge pair $(p_i, p_{i+1})$ and $(p_j, p_{j+1})$, the delta tour cost $\Delta D$ is evaluated in $\mathcal{O}(1)$ constant time:
$$\Delta D = \left[\text{Dist}(p_i, p_j) + \text{Dist}(p_{i+1}, p_{j+1})\right] - \left[\text{Dist}(p_i, p_{i+1}) + \text{Dist}(p_j, p_{j+1})\right]$$
If $\Delta D < 0$, the sub-segment $[p_{i+1} \dots p_j]$ is reversed in place. Iteration terminates when no edge exchange satisfies $\Delta D < 0$, yielding a crossing-free, topologically optimal sequence.

#### 4. Digital Twin Shadow State Machine
Referring to **Figure 3**, the system architecture prevents destructive itinerary loss through an isolated shadow state machine:
- The **Active Store** maintains the committed itinerary $I_{\text{active}}$.
- Upon receipt of a circumstantial alert (e.g., precipitation telemetry from Open-Meteo indicating rainfall rate $R_{\text{rain}} \ge 15\,\text{mm/hr}$ or a user delay report $\Delta t_{\text{late}} \ge 60\,\text{min}$), a clone $I_{\text{twin}} \leftarrow \text{structuredClone}(I_{\text{active}})$ is created in isolated shadow memory.
- The adaptation algorithm scans $I_{\text{twin}}$ for exposed outdoor venues:
  $$\text{IsOutdoor}(p) \iff c_p \in \{\text{nature}, \text{adventure}\} \lor \text{tags}_p \cap \{\text{fort}, \text{trek}, \text{garden}, \text{lake}, \text{viewpoint}\} \neq \emptyset$$
- Exposed venues are substituted with top-ranked indoor cultural/museum venues from candidate pool $\mathcal{P}_{\text{indoor}}$ based on spatial proximity score:
  $$\text{Score}(p_{\text{candidate}}) = \left(10 - \min(\text{Dist}(p_{\text{orig}}, p_{\text{cand}}), 10)\right) + 3 \cdot \mathbb{I}_{c_{\text{match}}} + 2 \cdot \text{Popularity}(p_{\text{cand}})$$
- The resulting plan is visually rendered in the Digital Twin interface. The active itinerary $I_{\text{active}}$ is mutated *only* upon explicit user commit confirmation, completely eliminating accidental plan destruction.

#### 5. Full-Duplex Multi-Modal Voice Loop and Barge-In Architecture
Referring to **Figure 5**, the client terminal executes a continuous dual-channel audio loop:
- **Continuous Wake-Spotter:** Operates client-side speech recognition listening for acoustic phoneme representations of wake words ("Hey Roam", "Hey Roamy", "Hey Vibe").
- **Neural Synthesis Thread:** Concurrently streams synthesized audio via Microsoft Edge Neural TTS or Web Speech Synthesis.
- **Acoustic Barge-In Processor:** When the synthetic audio is actively playing ($S_{\text{speaking}} = \text{true}$) and the user speaks, the audio frame is intercepted. The processor evaluates:
  1. *Stop Command Match:* If utterance $U \in \{\text{stop}, \text{wait}, \text{pause}, \text{cancel}, \text{hold on}, \text{be quiet}, \text{shut up}\}$, synthesis is aborted instantly via `interruptAllSpeech()`.
  2. *Wake Word Match:* If wake word detected, playback is muted, a chime is rendered, and speech capture is initialized.
  3. *New Conversational Instruction:* If a command of length $> 5$ characters is detected, synthesis is cancelled and the instruction is immediately routed to the NLU pipeline.
  4. *Stopword Filtering:* Common linguistic filler words ("like", "about", "around", "just", "only") are filtered through a blacklist dictionary, preventing erroneous geocoder calls.

#### 6. Single-Day Rescheduling Engine (`reschedule_day`)
When a user specifies a strict temporal cap on a specific day (e.g., *"On Day 1 I can only roam for 6 hours max"*):
- The engine identifies target day index $k$.
- The engine preserves all other days $D_m$ ($m \neq k$) untouched.
- For day $k$, the engine evaluates total day hours $H_k$. If $H_k > H_{\text{max}}$, the engine iteratively trims lowest-priority non-meal, unlocked afternoon stops until $H_k \le H_{\text{max}}$, retaining designated breakfast and lunch anchors.

---

### 10. CLAIMS

#### We Claim:

1. **A computer-implemented system for dynamic, biologically paced travel itinerary generation and environmental adaptation**, the system comprising:
   - at least one processor; and
   - at least one memory communicatively coupled to the at least one processor, storing instructions that, when executed by the at least one processor, cause the system to:
     - ingest geographic points of interest (POIs) across a plurality of distributed keyless open-data repositories for a target destination, each POI comprising geospatial coordinates, category classifications, and operational dwell durations;
     - establish an active itinerary state comprising an ordered sequence of POIs across one or more days;
     - compute an optimal traversal path for each day using a 2-Opt local search combinatorial heuristic evaluating geospatial displacement between successive POIs;
     - evaluate an exertion index for each POI, and upon detecting a high-exertion activity characterized by dwell duration exceeding a predetermined exertion threshold or physical activity classification, dynamically inject a biological recovery buffer time ($T_{\text{fatigue}}$) into a sequential daily schedule timeline; and
     - automatically align candidate meal venues within predefined circadian physiological time windows without duplicating venues across multi-day itineraries.

2. The system as claimed in claim 1, wherein the instructions further cause the system to maintain a dual-layer client-side reactive store comprising:
   - an **Active Itinerary State** representing an active confirmed travel schedule; and
   - an isolated **Digital Twin Shadow State** instantiated in volatile memory;
   wherein upon receiving an environmental disruption event comprising meteorological precipitation telemetry or schedule delay parameters, the system executes simulated venue substitutions and route recalculations exclusively within the Digital Twin Shadow State without modifying the Active Itinerary State until explicit user confirmation is received.

3. The system as claimed in claim 2, wherein the environmental disruption event is derived from keyless meteorological telemetry indicating precipitation exceeding a threshold ($R_{\text{rain}} \ge 15\text{ mm/hr}$), and wherein the shadow state automatically replaces exposed outdoor POIs with sheltered indoor cultural POIs ranked by geographic proximity and category affinity.

4. The system as claimed in claim 1, further comprising a **Full-Duplex Multimodal Voice Interface** configured to:
   - execute continuous client-side acoustic wake-word spotting;
   - output synthesized neural auditory responses through an audio output interface; and
   - execute an acoustic barge-in parser during active audio playback that detects user speech over the audio playback, discriminates between termination phrases, conversational modification commands, and ambient acoustic noise, and selectively interrupts the active audio playback upon detecting a valid command without deadlocking the speech recognition pipeline.

5. The system as claimed in claim 4, wherein the voice interface includes a natural language processing module that cross-references extracted geographic candidates against a predetermined stopword dictionary to prevent conversational filler terms, including the term "like", from triggering external geocoding requests or modifying active destination parameters.

6. The system as claimed in claim 1, wherein the instructions cause the system to execute a dedicated **Single-Day Rescheduling Operation** (`reschedule_day`) configured to:
   - identify a specified target day index within an active multi-day itinerary;
   - retain all non-targeted days in the multi-day itinerary in an unmodified state; and
   - iteratively prune unlocked, non-meal POIs scheduled in afternoon time slots on the specified target day until total daily operational duration satisfies a user-specified maximum daily hour constraint ($H_{\text{max}}$).

7. The system as claimed in claim 1, wherein the biological recovery buffer time ($T_{\text{fatigue}}$) is non-linear and assigned as:
   - at least 45 minutes when the POI dwell duration is $\ge 180$ minutes or classified as a mountain trek, hiking trail, or historical fortress climb; and
   - at least 20 minutes when a traveler persona is designated as a family group.

8. The system as claimed in claim 1, wherein the plurality of distributed open-data repositories includes OpenStreetMap Overpass QL, Photon geocoding, Wikidata SPARQL, and Open-Meteo, accessed asynchronously through keyless endpoints governed by client-side circuit breakers that fall back to local cached geospatial databases upon remote node degradation.

9. **A computer-implemented method for generating biologically paced, disruption-resilient travel itineraries**, the method executed by one or more processors and comprising the steps of:
   - receiving, via a natural language user interface, a travel query comprising destination, duration, and temporal constraint parameters;
   - harvesting geographic candidate POIs from distributed keyless open-data endpoints;
   - partitioning candidate POIs into daily clusters using radial angular sorting from a geographic starting anchor;
   - optimizing the order of POIs in each daily cluster via a 2-Opt combinatorial permutation algorithm;
   - detecting strenuous physical exertion stops in the optimized order and dynamically injecting a calculated biological recovery buffer ($T_{\text{fatigue}} \ge 45\text{ min}$) into a scheduled timeline;
   - slotting authentic meal venues into fixed circadian time windows matching breakfast, lunch, and dinner while enforcing zero cross-day venue repetition; and
   - rendering the optimized itinerary on an interactive vector cartographic interface concurrently with an interactive 3D WebGL ambient assistant displaying physical banking telemetry correlated with route computation states.

10. The method as claimed in claim 9, further comprising:
    - instantiating an isolated Digital Twin shadow state in volatile memory duplicate to an active itinerary state;
    - executing what-if weather simulations on the shadow state upon receipt of hyper-local weather alerts; and
    - substituting outdoor POIs with sheltered indoor alternatives within the shadow state without corrupting the active itinerary state.

11. The method as claimed in claim 9, further comprising executing full-duplex speech interaction wherein an active neural speech output is interrupted in real time upon detecting user voice commands matching interruptive stop phrases or itinerary modification requests.

12. The method as claimed in claim 9, wherein upon receiving a temporal bounding constraint defining an explicit start hour and end hour, the method initializes daily scheduling at the explicit start hour and automatically prunes stops exceeding the explicit end hour.

13. The method as claimed in claim 9, further comprising moderating community-submitted host experiences via an automated guardrail pipeline verifying phone regex structures, bounding coordinates, and price outlier variances prior to persisting records to an edge database.

14. **A non-transitory computer-readable storage medium** storing a computer program comprising instructions which, when executed by one or more processors, cause the one or more processors to carry out the method of claim 9.

15. The computer-readable storage medium as claimed in claim 14, wherein the instructions further cause the one or more processors to carry out the method of claims 10 to 13.

---

### 11. ABSTRACT OF THE INVENTION

#### ABSTRACT
Disclosed is a system and computer-implemented method for autonomous hyper-local travel itinerary generation, biological exertion pacing, and non-destructive environmental adaptation. The system captures travel intent via a full-duplex multimodal conversational interface featuring continuous acoustic wake-word spotting and real-time barge-in interruption. A combinatorial routing engine executes a 2-Opt local search over candidate geographic points of interest harvested keylessly across federated open-data repositories. A biological fatigue engine detects strenuous activities (such as treks and fortress climbs) and automatically injects non-linear biological recovery buffers ($T_{\text{fatigue}} \ge 45\text{ min}$) and aligns meal anchors across circadian windows while guaranteeing zero cross-day place repetition. An isolated Digital Twin shadow state machine enables non-destructive real-time simulation of meteorological disruptions (rain, heat) and delays, substituting sheltered venues without corrupting active itinerary data structures.

---

### 12. SIGNATURE OF APPLICANTS / INVENTORS

Dated this 31st day of October, 2026.

1. **Churnika Chaudhari**: ______________________________________
2. **Yash Shingan**: ______________________________________
3. **Sajid Pathan**: ______________________________________
4. **Omkar Shinde**: ______________________________________
5. **Dr. Kavita Wagh**: ______________________________________

*(Applicants & True and First Inventors)*
