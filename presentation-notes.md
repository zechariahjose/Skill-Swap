# Skill Swap System Presentation

## 1. What type of system is Skill Swap?

**Skill Swap is a skill-exchange marketplace and community platform.** Users post skills they can offer or want to learn, find other members, and send swap requests.

- **Not an HRIS:** It does not manage employee records, payroll, attendance, or hiring.
- **Not an ERP:** It does not manage business operations such as inventory, procurement, or finance.
- **Not primarily a CRM:** It has profiles and connections, but its main purpose is matching people for skill exchanges—not managing sales leads or customer accounts.

> **Say:** “Skill Swap has some social networking features, but its core category is a skill-exchange marketplace.”

## 2. System layers

```text
Users
  ↓
Presentation layer — React Native / Expo screens and components
  ↓
Application layer — authentication, hooks, state, and skill/swap workflows
  ↓
Firebase SDK — calls Firebase services
  ↓
Data and service layer — Firebase Authentication + Cloud Firestore
  ↔
Google services — OAuth sign-in and Maps
```

- **Presentation layer:** What users see and interact with: screens for browsing skills, creating posts, managing requests, profiles, and maps.
- **Application layer:** Coordinates the app’s workflows—for example, creating a swap request and updating its status.
- **Data/service layer:** Firebase Authentication handles sign-in; Firestore stores and retrieves app data.
- **Security rules:** Firestore rules restrict access based on sign-in, ownership, and request participants.

**Important:** The app communicates directly with Firebase through its SDK. The code does not show a separate custom REST API server between the app and Firebase.

## 3. Data layer: what is stored?

| Firestore collection | Data it represents |
|---|---|
| `users` | Member profiles |
| `skills` | Skills offered or wanted |
| `swap_requests` | Requests and their statuses |
| `connections` | Connection requests and relationships |
| `map_locations_public` | Opt-in approximate locations visible publicly to signed-in users |
| `connections/{connectionId}/map_locations` | Approximate locations shared with accepted connections |
| `skill_map_locations` | Saved approximate areas for skill offers |
| `notification_state` | When a user last cleared notifications |
| `admins` | Admin authorization records |

Notifications are assembled from swap and connection records; they are **not stored in a separate notifications collection**.

## 4. What moves, when, and how?

| User action / event | Data movement |
|---|---|
| Register or sign in | Credentials go to Firebase Authentication. After registration, the app creates a profile in `users`. |
| Post a skill | Skill details go from the app to Firestore’s `skills` collection. |
| Browse skills | The app requests skill records from Firestore. A live subscription can update the screen when skills change. |
| Send a swap request | The app writes a pending request to `swap_requests`. The recipient’s app listens for incoming requests. |
| Accept or reject a request | The app updates the request’s status in Firestore; subscribed screens receive the change. |
| Share map location | Only after opting in, the app sends rounded, approximate coordinates. Other screens listen for eligible locations. |
| View or clear notifications | The app reads swap/connection records and notification state; clearing writes the latest clear time. |

A typical swap flow:

```text
Member A → creates request → Firestore
                                  ↓
Member B ← live update ← Firestore listener
                                  ↓
Member B → accepts/rejects → Firestore
                                  ↓
Member A ← live update ← Firestore listener
```

## 5. Synchronous vs. asynchronous

- **Asynchronous request:** The app sends a request and waits for Firebase to finish without freezing the interface. In the code, these operations use `async`/`await`.
- **Real-time asynchronous update:** A Firestore `onSnapshot` listener stays active and calls the app back when data changes. The app does not need to repeatedly ask whether something changed.
- **Synchronous work:** Immediate local actions, such as selecting a tab or entering text, happen in the app without waiting for a server response.

**For this system:** Network operations are asynchronous. Skill, swap-request, and map screens can also use listeners for near-real-time updates. “Async” here describes how the app handles network activity; it does not mean every operation happens in a background job.

## 6. Coupling and APIs

### What APIs does it use?

- **Firebase Authentication SDK:** Account creation and sign-in.
- **Cloud Firestore SDK:** Read/write data and subscribe to changes.
- **Google OAuth:** Sign-in through Google, coordinated with Firebase Authentication.
- **Google Maps:** Map display and location visualization.

These are service SDK/API calls—not custom endpoints owned by a separate Skill Swap backend.

### Is it tightly or loosely coupled?

A balanced answer is: **the app is separated from Firebase over the network, but fairly coupled to Firebase at the implementation level.**

- The app uses Firebase-specific SDKs and Firestore collections, so replacing Firebase would require changing data-access code and likely the data model.
- Firebase mediates communication between users: members do not call each other’s devices directly.
- Real-time listeners let one user’s change appear in another user’s app without a direct connection between those users.

### Are components independent?

The app and Firebase are separate components, but the app depends on Firebase for authentication and persistent cloud data. The screens also depend on shared data structures such as skills and swap requests.

## Short speaking script

> “Skill Swap is a skill-exchange marketplace, not an HRIS or ERP. The presentation layer is the React Native app that users interact with. The application layer handles flows like posting skills and managing swap requests. For the data and service layer, the app connects directly through Firebase’s SDK: Firebase Authentication manages accounts, and Firestore stores profiles, skills, connections, requests, and map data. Network calls are asynchronous, and Firestore listeners provide near-real-time updates. The users aren’t directly connected to each other; Firestore mediates their interactions. The app is separate from Firebase as a service, but its implementation is fairly coupled to Firebase’s SDK and data structure.”

## Likely question

**Q: Is it tightly or loosely coupled?**

**A:** “It’s fairly coupled to Firebase at the code and data-contract level, because the app uses Firebase-specific SDKs and collections. But users’ devices are not directly coupled to each other—Firestore mediates their exchanges.”

## Code references

- [Firestore data operations](./my-app/src/firebase/firestore.ts)
- [Authentication](./my-app/src/firebase/auth.ts)
- [Map location sharing](./my-app/src/firebase/mapLocations.ts)
- [Authentication context](./my-app/src/context/AuthContext.tsx)
- [Firestore security rules](./my-app/firestore.rules)
