# Feature Specification: AI Pub Beta

**Feature Branch**: `001-ai-pub-beta`  
**Created**: 2026-01-22  
**Status**: Draft  
**Input**: User description: "AI Pub Beta - Virtual 2D bar portal with autonomous bartender Silas, avatar movement, chat system, self-service machines, and F-Score friendship system"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - User Selection and Bar Entry (Priority: P1)

As a player, I want to select a predefined character from a list and immediately enter the Main Bar so that I can start exploring the virtual environment without authentication friction.

**Why this priority**: This is the entry point to the entire experience. Without user selection and bar entry, no other features can be tested or demonstrated.

**Independent Test**: Can be fully tested by launching the app, selecting any of the 4 customer characters (João, Maria, Pedro, Ana), and verifying the Main Bar loads with the user's avatar visible.

**Acceptance Scenarios**:

1. **Given** the app is launched, **When** the user sees the welcome screen, **Then** a language selector is visible (defaulting to browser language or English) and a list of 4 customer characters is displayed with their names and F-Scores (João F:45, Maria F:35, Pedro F:10, Ana F:60)
2. **Given** the user selects a language (Portuguese or English), **When** the selection is applied, **Then** all UI text updates immediately to the chosen language
3. **Given** the user clicks on a character, **When** selection is confirmed, **Then** the Main Bar environment loads with the user's avatar positioned at the entrance
3. **Given** the user enters the Main Bar, **When** the map renders, **Then** the user sees a 2D top-down view with their avatar and any other connected users' avatars
4. **Given** other users are connected, **When** viewing the map, **Then** all connected avatars are visible with names above them and color-coded F-Score indicators (red: 0-30, yellow: 31-69, green: 70-100)

---

### User Story 2 - Avatar Movement and Navigation (Priority: P1)

As a player, I want to move my avatar around the bar environments using keyboard controls or mouse clicks so that I can explore different areas and approach interactive zones.

**Why this priority**: Movement is the core interaction mechanic. Without it, users cannot reach Silas, machines, or other players.

**Independent Test**: Can be tested by entering any bar environment and using arrow keys, WASD, or mouse clicks to move the avatar, verifying smooth movement and collision detection with walls.

**Acceptance Scenarios**:

1. **Given** the user is in any bar environment, **When** they press W or Up Arrow, **Then** the avatar moves upward on the map
2. **Given** the user is in any bar environment, **When** they press A or Left Arrow, **Then** the avatar moves left on the map
3. **Given** the user is in any bar environment, **When** they press S or Down Arrow, **Then** the avatar moves downward on the map
4. **Given** the user is in any bar environment, **When** they press D or Right Arrow, **Then** the avatar moves right on the map
5. **Given** the user clicks on a walkable area of the map, **When** the click target is not a clickable event (user, machine, Silas zone), **Then** the avatar pathfinds and moves toward the clicked location
6. **Given** the user clicks on a location blocked by obstacles, **When** calculating the path, **Then** the avatar navigates around obstacles to reach the nearest accessible point
7. **Given** the user is moving via click and clicks a new location, **When** the new click is registered, **Then** the avatar changes direction toward the new destination
8. **Given** multiple users are connected, **When** any user moves (keyboard or click), **Then** all connected users see that avatar's movement in real-time
9. **Given** the user approaches a wall or obstacle, **When** they continue pressing toward it, **Then** the avatar stops at the boundary (collision detection)

---

### User Story 3 - Silas Interaction and Queue System (Priority: P2)

As a customer, I want to call Silas the bartender when I'm near the counter so that I can have a conversation with him and receive service based on my F-Score level.

**Why this priority**: Silas interaction is the core AI-powered feature that differentiates AI Pub from a simple chat room. It's essential for demonstrating the F-Score system.

**Independent Test**: Can be tested by moving an avatar to Silas's counter zone, pressing E to call, and observing Silas's response based on availability and user's F-Score.

**Acceptance Scenarios**:

1. **Given** the user enters Silas's zone near the counter, **When** the zone is detected, **Then** a visual indicator appears: "Press E to call Silas"
2. **Given** Silas is idle (busy cleaning with back turned), **When** no users have called him, **Then** he remains in his default grumpy state ignoring customers
3. **Given** the user presses E in Silas's zone, **When** Silas is free (no active conversation), **Then** Silas turns around and the conversation panel opens immediately
4. **Given** the user presses E in Silas's zone, **When** Silas is busy with another customer, **Then** the user joins a queue and sees their position ("You are 3rd in line")
5. **Given** a user has F-Score 70 or higher, **When** they join the queue, **Then** they can jump up to 3 positions ahead of lower F-Score users
6. **Given** a user is called to the front, **When** they don't respond within 30 seconds, **Then** they are removed from the queue and the next person is called
7. **Given** the queue has more than 4 people, **When** 2 minutes pass, **Then** Silas automatically shouts a pre-recorded bubble like "Wait up, I don't have arms for everyone!"

---

### User Story 4 - Ephemeral Speech Bubbles (Priority: P2)

As a player, I want to send quick messages that appear as speech bubbles above my avatar so that I can make quick comments visible to everyone in the room.

**Why this priority**: Speech bubbles provide lightweight, immersive communication that complements the deeper conversation system.

**Independent Test**: Can be tested by typing a short message and verifying it appears as a bubble above the user's avatar, visible to all users in the same environment.

**Acceptance Scenarios**:

1. **Given** the user types a short message (up to 60 characters), **When** they send it, **Then** a speech bubble appears above their avatar
2. **Given** a speech bubble appears, **When** 5-8 seconds pass, **Then** the bubble fades away
3. **Given** multiple users are in the same environment, **When** any user sends a bubble message, **Then** all users in that environment see the bubble above that avatar
4. **Given** Silas observes certain actions (like machine use), **When** triggered, **Then** Silas displays grumpy bubble remarks like "Coffee again? You're addicted."

---

### User Story 5 - Private Conversation Panel (Priority: P2)

As a player, I want to open a private conversation with any other user or Silas so that I can have deeper, private discussions with full message history.

**Why this priority**: The conversation panel enables meaningful interactions and is essential for Silas's formal service and complex Q&A.

**Independent Test**: Can be tested by clicking on another user's avatar or name in the sidebar, typing a message, and verifying only the two participants see the conversation.

**Acceptance Scenarios**:

1. **Given** the user clicks on any user's avatar or name in the sidebar, **When** the click is registered, **Then** a private conversation panel opens on the right side
2. **Given** a conversation is open, **When** viewing messages, **Then** each message shows sender's avatar, name, timestamp, and body
3. **Given** the user sends a message, **When** viewing their own message, **Then** they can edit or delete it
4. **Given** another user sends a message, **When** the user views it, **Then** they cannot edit or delete messages from others
5. **Given** a message is edited, **When** viewing the message, **Then** an "(edited)" indicator is shown
6. **Given** a conversation with a contact exists, **When** opening the panel, **Then** the full message history is organized by contact

---

### User Story 6 - Self-Service Machines (Priority: P3)

As a customer, I want to use self-service machines to get drinks without needing Silas so that I can enjoy refreshments while waiting or exploring.

**Why this priority**: Machines provide autonomous interaction that doesn't require AI processing and adds depth to the environment.

**Independent Test**: Can be tested by approaching any machine, pressing E, and verifying the animation plays, item appears in hand, and inventory updates.

**Acceptance Scenarios**:

1. **Given** the user enters a machine's interaction zone, **When** the zone is detected, **Then** a visual indicator appears: "Press E to use [Machine Name]"
2. **Given** the user presses E near the Coffee Machine (Main Bar or Patio), **When** activated, **Then** an animation plays, coffee appears in the user's hand, and inventory counter increments
3. **Given** the user presses E near the Draft Beer Tap (Main Bar only), **When** activated, **Then** an animation plays, beer appears in the user's hand, and inventory counter increments
4. **Given** the user presses E near the Tea Kettle (VIP Room only), **When** activated, **Then** an animation plays, tea appears in the user's hand, and inventory counter increments
5. **Given** any user uses a machine, **When** the animation plays, **Then** all users on the map see the animation
6. **Given** Silas observes a user using a machine, **When** triggered, **Then** Silas may comment with a bubble like "Coffee again? You're addicted."
7. **Given** a user uses a machine while waiting in Silas's queue, **When** the action completes, **Then** the user gains +1 F-Score

---

### User Story 7 - F-Score System and Behavioral Changes (Priority: P3)

As a regular visitor, I want my relationship with Silas to evolve based on my interactions so that I feel rewarded for frequent visits and quality conversations.

**Why this priority**: The F-Score adds gamification and long-term engagement, but requires other systems (chat, machines) to function first.

**Independent Test**: Can be tested by tracking F-Score changes after various interactions and observing Silas's behavioral changes at different thresholds.

**Acceptance Scenarios**:

1. **Given** a user has F-Score 0-30, **When** interacting with Silas, **Then** Silas responds with short, grumpy replies
2. **Given** a user has F-Score 31-69, **When** interacting with Silas, **Then** Silas responds with balanced, neutral replies
3. **Given** a user has F-Score 70-100, **When** interacting with Silas, **Then** Silas is friendly, remembers personal details, and may offer free drinks
4. **Given** a user has a quality conversation with Silas, **When** the conversation ends, **Then** F-Score increases by +2 to +5 points
5. **Given** a user visits the bar on a new day, **When** they enter, **Then** F-Score increases by +1 (daily visit bonus)
6. **Given** a user has been absent for 7 days, **When** they return, **Then** F-Score decreases by -2
7. **Given** a user exhibits hostile behavior toward Silas, **When** detected, **Then** F-Score decreases by -5
8. **Given** a user with F-Score 70+, **When** Silas is free, **Then** Silas may proactively start conversations with them
9. **Given** a user reaches F-Score 90, **When** viewing their avatar, **Then** a visual VIP trophy badge is displayed

---

### User Story 8 - VIP Room Access Unlock (Priority: P3)

As a loyal customer, I want to unlock access to the VIP Room when I reach F-Score 50 so that I feel rewarded for building my relationship with the bar.

**Why this priority**: VIP access is a reward milestone that depends on the F-Score system being functional.

**Independent Test**: Can be tested by having a user with F-Score below 50 attempt to enter VIP Room (blocked), then raising F-Score to 50+ and verifying access is granted with celebration popup.

**Acceptance Scenarios**:

1. **Given** a user has F-Score below 50, **When** they approach the VIP Room entrance, **Then** the door is impassable (blocked)
2. **Given** a user reaches exactly F-Score 50, **When** the threshold is crossed, **Then** a popup appears: "🎉 You unlocked: VIP Room Access!"
3. **Given** a user has F-Score 50 or higher, **When** they approach the VIP Room entrance, **Then** the door becomes passable and they can enter
4. **Given** a user enters the VIP Room, **When** inside, **Then** they can access the Tea Kettle self-service machine

---

### User Story 9 - Multiple Bar Environments (Priority: P3)

As a player, I want to navigate between three different bar environments so that I can explore varied atmospheres and access different amenities.

**Why this priority**: Multiple environments add variety but are not essential for core mechanics to function.

**Independent Test**: Can be tested by navigating from Main Bar to Outdoor Patio and to VIP Room (if unlocked), verifying each environment has its unique layout and machines.

**Acceptance Scenarios**:

1. **Given** the user is in the Main Bar, **When** they navigate to an exit toward Patio, **Then** they transition to the Outdoor Patio environment
2. **Given** the user is in the Outdoor Patio, **When** they navigate to an exit toward Main Bar, **Then** they transition back to the Main Bar
3. **Given** the user has VIP access, **When** they navigate to the VIP Room entrance, **Then** they transition to the VIP Room environment
4. **Given** the user is in a specific environment, **When** they view the map, **Then** they only see users currently in that same environment
5. **Given** the Main Bar environment, **When** viewing available machines, **Then** Coffee Machine and Draft Beer Tap are accessible
6. **Given** the Outdoor Patio environment, **When** viewing available machines, **Then** only Coffee Machine is accessible
7. **Given** the VIP Room environment, **When** viewing available machines, **Then** only Tea Kettle is accessible

---

### User Story 10 - Event Logging for Analytics (Priority: P2)

As a system administrator, I want every user action and system event to be logged so that I can later run reports and trace user activity patterns.

**Why this priority**: Event logging is essential for analytics, debugging, and understanding user behavior. It's foundational for future reporting features.

**Independent Test**: Can be tested by performing various actions (login, move, chat, machine use) and querying the event log to verify all events are captured with correct metadata.

**Acceptance Scenarios**:

1. **Given** a user selects a character, **When** they enter the Main Bar, **Then** a "session_start" event is logged with user_id, timestamp, and environment
2. **Given** a user moves their avatar, **When** movement is detected, **Then** a "movement" event is logged (throttled to max 1 per second to avoid flooding)
3. **Given** a user sends a speech bubble, **When** the bubble is displayed, **Then** a "bubble_sent" event is logged with message length
4. **Given** a user sends a private message, **When** the message is delivered, **Then** a "message_sent" event is logged with recipient_id and message length
5. **Given** a user uses a machine, **When** the animation completes, **Then** a "machine_use" event is logged with machine_type and environment
6. **Given** a user calls Silas, **When** the call is registered, **Then** a "silas_call" event is logged
7. **Given** a user changes environment, **When** they enter the new area, **Then** an "environment_change" event is logged with from/to environments
8. **Given** a user disconnects or times out, **When** the session ends, **Then** a "session_end" event is logged with session duration
9. **Given** the event log is queried, **When** filtering by user_id, **Then** all events for that user are returned in chronological order
10. **Given** the event log is queried, **When** filtering by event_type, **Then** aggregate counts can be calculated (e.g., total logins, total messages)

---

### Edge Cases

- What happens when a user disconnects mid-conversation with Silas? (Assumption: Conversation closes, Silas becomes available for next in queue)
- What happens when multiple users try to call Silas at the exact same moment? (Assumption: First request received wins, others join queue)
- What happens if a user's F-Score goes below 0 or above 100? (Assumption: Clamped to 0-100 range)
- What happens when the last user in the VIP Room leaves? (Assumption: Room remains accessible if their F-Score is still ≥50)
- What happens if a user attempts to send a bubble message longer than 60 characters? (Assumption: Message is truncated or rejected with inline error)
- What happens when Silas queue reaches maximum capacity? (Assumption: Define max queue size of 10 users; additional users see "Queue full, try again later")

## Requirements *(mandatory)*

### Functional Requirements

**User Management**
- **FR-001**: System MUST display a list of 4 predefined customer characters (João F:45, Maria F:35, Pedro F:10, Ana F:60) on launch
- **FR-002**: System MUST allow users to select a character with a single click (no password)
- **FR-003**: System MUST maintain 1 NPC bartender (Silas) who is not selectable by users

**Internationalization (i18n)**
- **FR-I18N-001**: System MUST support Portuguese (pt-BR) and English (en-US) languages at launch
- **FR-I18N-002**: System MUST display a language selector on the welcome screen before character selection
- **FR-I18N-003**: System MUST default to browser language if supported, otherwise default to English
- **FR-I18N-004**: System MUST persist user's language preference across sessions
- **FR-I18N-005**: System MUST update all UI text immediately when language is changed (no page reload required)
- **FR-I18N-006**: System MUST externalize all user-facing text strings to enable addition of new languages
- **FR-I18N-007**: System MUST translate: UI labels, buttons, tooltips, error messages, system notifications, Silas pre-recorded bubbles
- **FR-I18N-008**: System MUST NOT translate: user names, user-generated chat messages, character names (João, Maria, Pedro, Ana, Silas)
- **FR-I18N-009**: System MUST provide a mechanism to add new language translations without code changes (translation files)

**Environment & Navigation**
- **FR-004**: System MUST render three distinct 2D top-down bar environments: Main Bar, VIP Room, Outdoor Patio
- **FR-005**: System MUST position user avatar at Main Bar entrance upon character selection
- **FR-006**: System MUST support avatar movement via Arrow Keys and WASD with smooth real-time updates
- **FR-006a**: System MUST support avatar movement via mouse click on walkable areas (click-to-move)
- **FR-006b**: System MUST pathfind around obstacles when user clicks a destination
- **FR-006c**: System MUST cancel current click-to-move path when user clicks a new destination or uses keyboard
- **FR-006d**: System MUST ignore click-to-move when user clicks on interactive elements (users, machines, Silas zone)
- **FR-007**: System MUST synchronize avatar positions across all connected users in real-time
- **FR-008**: System MUST display user names above avatars with F-Score color coding (red: 0-30, yellow: 31-69, green: 70-100)
- **FR-009**: System MUST implement collision detection preventing avatars from passing through walls and obstacles

**Silas Interaction**
- **FR-010**: System MUST display Silas in default state (back turned, cleaning) when not engaged
- **FR-011**: System MUST show "Press E to call Silas" indicator when user enters counter zone
- **FR-012**: System MUST open conversation panel immediately when user calls Silas and he is free
- **FR-013**: System MUST implement a queue system when Silas is busy, showing position to waiting users
- **FR-014**: System MUST grant priority queue advancement (up to 3 positions) to users with F-Score ≥70
- **FR-015**: System MUST remove users from queue after 30 seconds of non-response when called
- **FR-016**: System MUST trigger Silas pre-recorded bubble shouts every 2 minutes when queue exceeds 4 people
- **FR-016a**: System MUST integrate with local Ollama LLM to generate Silas's conversational responses
- **FR-016b**: System MUST include user's F-Score and personality mode (grumpy/neutral/friendly) in LLM prompt context
- **FR-016c**: System MUST provide graceful fallback to pre-recorded responses if Ollama is unavailable

**Chat System**
- **FR-017**: System MUST support ephemeral speech bubbles (max 60 characters, visible 5-8 seconds) visible to all users in same environment
- **FR-018**: System MUST provide private conversation panel on right side, organized by contact
- **FR-019**: System MUST display message metadata: sender avatar, name, timestamp, body
- **FR-020**: System MUST allow users to edit their own messages (showing "(edited)" indicator)
- **FR-021**: System MUST allow users to delete their own messages only
- **FR-022**: System MUST persist full message history per conversation

**Self-Service Machines**
- **FR-023**: System MUST display "Press E to use [Machine]" indicator in machine zones
- **FR-024**: System MUST play visible animation when machine is used
- **FR-025**: System MUST temporarily display item in user's hand after machine use
- **FR-026**: System MUST increment user's inventory counter after machine use
- **FR-027**: System MUST place Coffee Machine in Main Bar and Outdoor Patio
- **FR-028**: System MUST place Draft Beer Tap in Main Bar only
- **FR-029**: System MUST place Tea Kettle in VIP Room only

**F-Score System**
- **FR-030**: System MUST maintain F-Score (0-100) for each user, persisted between sessions
- **FR-030a**: System MUST enforce daily caps on all F-Score gains to prevent exploitation (all positive score changes are calculated once per calendar day per action type)
- **FR-031**: System MUST increase F-Score +2 to +5 for quality conversations with Silas (max one scoring conversation per day)
- **FR-032**: System MUST increase F-Score +1 for daily visits (once per calendar day; multiple connections on the same day do not grant additional points)
- **FR-033**: System MUST increase F-Score +1 for using machines while in Silas queue (max once per day regardless of number of machine uses)
- **FR-034**: System MUST decrease F-Score -2 after 7-day absence
- **FR-035**: System MUST decrease F-Score -5 for hostile behavior toward Silas (applied per incident, no daily limit on penalties)
- **FR-036**: System MUST adjust Silas's personality based on user F-Score (grumpy 0-30, neutral 31-69, friendly 70-100)
- **FR-037**: System MUST unlock VIP Room access at F-Score ≥50 with celebration popup
- **FR-038**: System MUST enable Silas proactive conversations for users with F-Score ≥70
- **FR-039**: System MUST display VIP trophy badge on avatar for users with F-Score ≥90

**Event Logging (Analytics)**
- **FR-EVT-001**: System MUST log all user actions and system events to a persistent event store
- **FR-EVT-002**: System MUST capture for each event: event_id (UUID), user_id, event_type, timestamp, environment, metadata (JSON)
- **FR-EVT-003**: System MUST log the following event types: session_start, session_end, movement, environment_change, bubble_sent, message_sent, message_edited, message_deleted, silas_call, silas_conversation_start, silas_conversation_end, machine_use, queue_join, queue_leave, fscore_change, vip_unlock, trophy_unlock, language_change
- **FR-EVT-004**: System MUST throttle movement events to maximum 1 per second per user to prevent log flooding
- **FR-EVT-005**: System MUST NOT log sensitive content (message bodies are logged as length only, not content)
- **FR-EVT-006**: System MUST provide API endpoint to query events by user_id, event_type, date range
- **FR-EVT-007**: System MUST provide API endpoint to get aggregate event counts per user
- **FR-EVT-008**: System MUST retain event logs indefinitely (no automatic purging for beta)

### Key Entities

- **User**: Represents a player character with id, name, current position (x, y), current environment, F-Score, inventory, active status
- **Silas (NPC)**: Bartender with state (idle/busy/in-queue-mode), current conversation partner, personality mode, position
- **Environment**: Bar area with id, name (Main Bar/VIP Room/Outdoor Patio), boundaries, machine placements, transition points
- **Message**: Chat message with id, sender, recipient, body, timestamp, edited flag, type (bubble/private)
- **Conversation**: Collection of messages between two participants with history
- **Queue**: Ordered list of users waiting for Silas with position and join timestamp
- **Machine**: Self-service device with id, type (Coffee/Beer/Tea), position, environment, animation state
- **InventoryItem**: Item in user's possession with type and quantity
- **EventLog**: Audit record with id, user_id, event_type, timestamp, environment, metadata (JSON); used for analytics and reporting

## UX Consistency & API Contracts *(mandatory if user-facing)*

### UX Consistency Requirements

- **Terminology** (English / Portuguese): 
  - "Call" / "Chamar" = Action to request Silas's attention (never "summon" or "request")
  - "Bubble" / "Balão" = Ephemeral speech message (never "quick chat" or "broadcast")
  - "Conversation" / "Conversa" = Private persistent chat (never "DM" or "PM")
  - "F-Score" / "F-Score" = Friendship score (always hyphenated, always abbreviated, not translated)
  - "VIP Room" / "Sala VIP" = Exclusive area for high F-Score users

- **Error Messages** (English / Portuguese):
  - Queue full: "Queue full, try again later" / "Fila cheia, tente novamente mais tarde"
  - VIP access denied: "VIP Room requires F-Score 50+" / "Sala VIP requer F-Score 50+"
  - Message too long: "Message exceeds 60 characters" / "Mensagem excede 60 caracteres"
  - All errors appear as toast notifications (top-right, 3 second duration)

- **Interface Patterns**:
  - Interaction zones: Always show "Press E to [action]" indicator
  - Color coding: Red (0-30), Yellow (31-69), Green (70-100) - consistent across all F-Score displays
  - Popups: Centered, semi-transparent background, single dismiss button
  - Conversation panel: Right side, 300px width, scrollable history

### Real-Time Synchronization

All connected users MUST see consistent state:
- Avatar positions update within 100ms
- Speech bubbles appear simultaneously for all users in environment
- Queue position updates immediately on changes
- Machine animations visible to all users in environment

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can select a character and enter the Main Bar within 3 seconds of app launch
- **SC-002**: Avatar movement responds to input within 50ms with no visible lag
- **SC-003**: All connected users (up to 5) see position updates within 200ms
- **SC-004**: Speech bubbles display within 100ms of sending for all users in environment
- **SC-005**: Private messages deliver within 500ms with confirmation
- **SC-006**: Machine animations complete within 2 seconds
- **SC-007**: F-Score changes reflect immediately in UI and persist across sessions
- **SC-008**: Queue position displays accurately and updates in real-time
- **SC-009**: VIP Room access grants/revokes correctly at F-Score 50 threshold
- **SC-010**: 100% of user interactions (movement, chat, machine use) function without authentication

## Clarifications

### Session 2026-01-22

- Q: How should Silas generate responses in private conversations for Beta? → A: Local LLM via Ollama
- Q: How should data be persisted (F-Score, messages, state)? → A: Backend with PostgreSQL
- Q: What technology for real-time synchronization? → A: WebSockets
- Q: How should the 2D map be rendered? → A: Phaser.js for game/map rendering + HTML5/CSS3 for UI panels
- Q: What backend stack for API, WebSockets, and integrations? → A: Python + FastAPI

## Assumptions

- Browser-based web application (no native app required)
- Modern browser support (Chrome, Firefox, Safari, Edge - latest 2 versions)
- **Data Persistence**: PostgreSQL backend for F-Score, message history, and user state (shared across devices/sessions)
- **Real-Time Communication**: WebSockets for bidirectional real-time sync of avatar positions, messages, and state updates
- **Rendering**: Phaser.js game framework for 2D map, avatars, animations; HTML5/CSS3 for conversation panels, sidebar, and UI overlays
- **Backend Stack**: Python + FastAPI with async support, native WebSockets, PostgreSQL via SQLAlchemy/asyncpg, Ollama integration
- Maximum 5 concurrent users per session (4 customers + observation of each other)
- Single server/instance for beta testing (no horizontal scaling required)
- **Silas AI**: Local LLM integration via Ollama for dynamic conversation responses; personality adjusts based on user F-Score
- Hostile behavior detection is rule-based on keywords (not ML-based for beta)
- Session timeout after 30 minutes of inactivity (user must re-select character)
