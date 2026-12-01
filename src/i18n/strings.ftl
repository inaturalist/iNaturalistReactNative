### Source strings for iNaturalistReactNative
###
### Notes for Translators
### * See https://crowdin.com/project/inaturalistios/discussions/58 for notes
###   on this file format
###
### Notes for Developers
### * GroupComments (comments beginning w/ ##) are not allowed because all
###   strings in this file will be alphabetized and it's impossible to
###   determine where group comments should fit in.
### * Keys should match their content closely but not exceed 100 chars
### * Try to annotate all strings with comments to provide context for
###   translators, especially for fragments and any situation where the
###   meaning is open to interpretation without context
### * Use different strings for synonyms, e.g. stop--noun and stop--verb, as
### * Use double dashes to make keys with the same values in English unique or
###   to otherwise annotate them, e.g. stop--noun or casual--quality-grade
###   these might have different translations in different languages
### * Accessibility hints are used by screen readers to describe what happens
###   when the user interacts with an element
###   (https://developer.apple.com/documentation/uikit/uiaccessibilityelement/1619585-accessibilityhint).
###   The iOS Guidelines defines it as "A string that briefly describes the
###   result of performing an action on the accessibility element." We write
###   them in third person singular ending with a period.

# Subheader under logo in the login screen
A-global-community-for-nature = A global community for nature
# Onboarding Impact screen: body of a story about an invasive lace bug found
# in London
A-London-commuter-noticed-a-tiny-insect = A London commuter noticed a tiny insect and shared a photo on iNaturalist. It turned out to be an invasive species previously not recorded in the area for 18 years.
# Onboarding observation story screen: checklist item completeing "An
# observation is:". Text in tags is bold
a-photo-or-sound-recording = <0>a </0><1>photo</1><0> or </0><1>sound recording</1>
# Onboarding Impact screen: body of a story about a new mantis species found in
# Australia. Text in <1> tags is a scientific name, shown in italics
A-woman-walking-in-her-neighborhood-photographed-a-mantis = <0>A woman walking in her neighborhood photographed a mantis, and it turned out to be a species completely new to science — now named </0><1>Inimia nat</1><0>, or </0><1>I. nat</1><0> for short.</0>
# Header for a general description, e.g. of a user, or of iNaturalist itself
ABOUT = ABOUT
ABOUT-COLLECTION-PROJECTS = ABOUT COLLECTION PROJECTS
ABOUT-INATURALIST = ABOUT INATURALIST
# About the Data Quality Assessment
ABOUT-THE-DQA = ABOUT THE DQA
About-the-DQA-description = The Quality Grade summarizes the accuracy, precision, completeness, relevance, and appropriateness of an iNaturalist observation as biodiversity data. Some attributes are automatically determined, while others are subject to a vote by iNat users. iNaturalist shares licensed "Research Grade" observations with a number of data partners for use in science and conservation.
ABOUT-TRADITIONAL-PROJECTS = ABOUT TRADITIONAL PROJECTS
ABOUT-UMBRELLA-PROJECTS = ABOUT UMBRELLA PROJECTS
# Label for a taxon when a user prefers to see or hear the common name first
accessible-comname-sciname = { $commonName } ({ $scientificName })
# Label for a taxon when a user prefers to see or hear the scientific name first
accessible-sciname-comname = { $scientificName } ({ $commonName })
# Alert message shown after account deletion
Account-Deleted = Account Deleted
# Label for button that shows all account settings
ACCOUNT-SETTINGS = ACCOUNT SETTINGS
ACTIVITY = ACTIVITY
# Label for a button that adds a vote of agreement
Add-agreement = Add agreement
ADD-AN-ID = ADD AN ID
Add-an-ID-Later = Add an ID Later
ADD-COMMENT = ADD COMMENT
Add-Date-Time = Add Date/Time
# Label for a button that adds a vote of disagreement
Add-disagreement = Add disagreement
ADD-EVIDENCE = ADD EVIDENCE
# Label for a button that shows options for adding evidence, e.g. camera,
# photo library, sound, etc
Add-evidence = Add evidence
Add-favorite = Add favorite
Add-Location = Add Location
ADD-LOCATION-FOR-BETTER-IDS = ADD LOCATION FOR BETTER IDS
# Accessibility hint for adding a location to a new obseration in the Match screen new user flow
Add-location-to-refresh-suggestions = Add location to refresh suggestions
# Accessibility label for a button that starts the process of adding an
# observation, e.g. the button in the tab bar
Add-observations = Add observations
Add-optional-notes = Add optional notes
Add-to-Projects = Add to Projects
ADD-TO-PROJECTS = ADD TO PROJECTS
# Toast shown after the user saves the current Explore search
Added-to-Saved-Searches = Added to Saved Searches
Added-to-X-Projects =
    Added to { $count } { $count ->
        [one] Project
       *[other] Projects
    }
# Hint for a button that adds an identification
Adds-ID = Adds ID
# Hint for a button that adds a vote of agreement
Adds-your-vote-of-agreement = Adds your vote of agreement
# Hint for a button that adds a vote of disagreement
Adds-your-vote-of-disagreement = Adds your vote of disagreement
# Label for toggling app mode between default and advanced settings
Advanced-Mode = Advanced Mode
# Header of the advanced search screen
ADVANCED-SEARCH = ADVANCED SEARCH
# Link to the advanced search screen with more search filters
Advanced-Search = Advanced Search
ADVANCED-SETTINGS = ADVANCED SETTINGS
Affiliation = Affiliation: { $site }
After-capturing-or-importing-photos-show = After capturing or importing photos, show:
# Label for button that adds an identification of the same taxon as another identification
Agree = Agree
# Label for button that adds an identification of the same taxon as another identification
AGREE = AGREE
AGREE-WITH-ID = AGREE WITH ID?
Agree-with-ID-description = Would you like to agree with the ID and suggest the following identification?
# This is what we call the camera that
# overlays identification suggestions in real time
AI-Camera = AI Camera
ALL = ALL
All = All
All-observation-options--list = All observation options: iNaturalist AI Camera, Standard Camera, Uploading from Photo Library, and Sound Recorder
All-observations = All observations
All-observations-need-a-date-and-location-to-be-used-for-science = All observations need a date and location to be used for science. Please edit observations if they need more information.
All-organisms = All organisms
All-required-fields-have-been-filled = All required fields have been filled
# As in intellectual property rights over a photo or other creative work
all-rights-reserved = all rights reserved
All-taxa = All taxa
ALLOW-LOCATION-ACCESS = ALLOW LOCATION ACCESS
# Link on the onboarding sign-up email step that opens Login. The <0> part is
# the question and the <1> part is the bold link text.
Already-have-an-account-Log-in = <0>Already have an account? </0><1>Log in</1>
# Button asking if user has an existing iNaturalist account
Already-have-an-iNaturalist-account = Already have an iNaturalist account?
# Display name for the iconic taxa category for amphibia
Amphibians = Amphibians
An-Internet-connection-is-required = An Internet connection is required to load more observations.
# Onboarding observation story screen: introduces a checklist of what makes an
# observation; each item that follows completes this sentence
An-observation-is = An observation is:
# Message shown to the user after they have left the AI camera where they may
# have seen a species suggestion but before they land on the match screen,
# where they might see a better suggestion.
Analyzing-for-the-best-identification = Analyzing for the best identification...
# Title of a camera tip about insects
Antennae-legs-and-wings = Antennae, legs, and wings
# Option when choosing a value for an date filter that indicates any value is
# acceptable
Any--date = Any
# Option when choosing a value for an Establishment Means filter that
# indicates any value is acceptable
Any--establishment-means = Any
# Option when choosing a value for an media type filter that indicates any
# value is acceptable
Any--media-type = Any
# Option when choosing a value for an project filter that indicates any value
# is acceptable
Any--project = Any
# Option when choosing a value for an quality grade filter that indicates any
# value is acceptable
Any--quality-grade = Any
# Option when choosing a value for an user filter that indicates any value is
# acceptable
Any--user = Any
#  Geoprivacy sheet descriptions
Anyone-using-iNaturalist-can-see = Anyone using iNaturalist can see where this species was observed, and scientists can most easily use it for research.
APP-LANGUAGE = APP LANGUAGE
# Combine pieces of a person's name provided by Apple. See
# https://developer.apple.com/documentation/foundation/nspersonnamecomponents
# for documentation of what the variables mean. The JOIN function will
# combine all the arguments and separate them by the "separator" option. For
# example, JOIN($givenName, $familyName) might result in a string like "Jane
# Doe". You can ommit pieces of the name, or choose not to use the JOIN
# function if you want, but the easiest thing to do is probably just to alter
# the order of the pieces.
apple-full-name = { JOIN($namePrefix, $givenName, $middleName, $nickname, $familyName, $nameSuffix, separator: " ") }
# Month of April
April = April
# Display name for the iconic taxa category for arachnida
Arachnids = Arachnids
Are-you-an-educator = Are you an educator wanting to use iNaturalist with your students?
Are-you-sure-you-want-to-log-out = Are you sure you want to log out of your iNaturalist account? All observations that haven’t been uploaded to iNaturalist will be deleted.
# Accessibility hint for the close button on onboarding steps, which opens a sheet asking whether to exit
Asks-whether-to-exit = Asks whether to exit.
# Onboarding observation story screen: checklist item completing "An
# observation is:". Text in tags is bold
at-the-time-and-place-you-saw-it = <0>at the </0><1>time and place</1><0> you saw it.</0>
attribution-cc-by = some rights reserved (CC BY)
attribution-cc-by-nc = some rights reserved (CC BY-NC)
attribution-cc-by-nc-nd = some rights reserved (CC BY-NC-ND)
attribution-cc-by-nc-sa = some rights reserved (CC BY-NC-SA)
attribution-cc-by-nd = some rights reserved (CC BY-ND)
attribution-cc-by-sa = some rights reserved (CC BY-SA)
# Month of August
August = August
# Country name, shown as the location of a story on the onboarding Impact screen
Australia = Australia
# Title of a camera tip about reptiles
Back-and-full-body = Back and full body
# Title of a camera tip about amphibians
Back-of-the-animal = Back of the animal
# Returns user to login screen
BACK-TO-LOGIN = BACK TO LOGIN
# Explanation on observation details for an observation with casual quality grade
Because-this-observation-is-of-a-pet-garden-plant-or-zoo-animal = Because this observation is of a pet, garden plant, or zoo animal, it is not eligible for research grade.
# Display name for the iconic taxa category for aves
Birds = Birds
BLOG = BLOG
# Title of a camera tip about mollusks
Body-parts-and-colors = Body parts and colors
# Accessibility label for bulk import / photo import button
# These are used by screen readers to label actionable elements iOS: https://developer.apple.com/documentation/uikit/uiaccessibilityelement/1619577-accessibilitylabel
# iOS Guidelines "A string that succinctly identifies the accessibility element." Starts with capital letter, no ending punctuation.
Bulk-importer = Bulk importer
# Onboarding welcome screen: consent shown above the Get Started and Log In
# buttons. <0> is a link to a screen explaining the terms and data licensing
By-continuing-you-agree-to-our-Terms-of-Use-and-Privacy-Policy-Learn-More = By continuing, you agree to our Terms of Use and Privacy Policy. <0>Learn More</0>
By-exiting-changes-not-saved = By exiting, changes to your observation will not be saved.
By-exiting-observation-not-saved = By exiting, your observation will not be saved.
By-exiting-your-observations-not-saved = By exiting, your observations will not be saved. You can save them to your device, or you can delete them.
By-exiting-your-photos-will-not-be-saved = By exiting, your photos will not be saved.
By-exiting-your-recorded-sound-will-not-be-saved = By exiting, your recorded sound will not be saved.
# Button in explore filters to search for species or observations by the signed in user
BY-ME = BY ME
# Lead in to a list including "Get your identifcation verified..." and "Share your observation..."
By-uploading-your-observation-to-iNaturalist-you-can = By uploading your observation to iNaturalist, you can:
Camera = Camera
# Label for a button on the camera that opens tips for taking good photos
Camera-tips = Camera tips
CANCEL = CANCEL
Cancel = Cancel
# Accessibility label for a button that closes the photo cropper without cropping
Cancel-crop = Cancel crop
Captive-Cultivated = Captive/Cultivated
# Quality grade indicating observation does not quality for Needs ID or
# Research Grade, e.g. missing media, voted out, etc.
Casual--quality-grade = Casual
# Short label for the Creative Commons Attribution license
CC-BY = CC BY
# Short label for the Creative Commons Attribution-NonCommercial license
CC-BY-NC = CC BY-NC
# Short label for the Creative Commons Attribution-NonCommercial-NoDerivatives license
CC-BY-NC-ND = CC BY-NC-ND
# Short label for the Creative Commons Attribution-NonCommercial-ShareAlike license
CC-BY-NC-SA = CC BY-NC-SA
# Short label for the Creative Commons Attribution-NoDerivatives license
CC-BY-ND = CC BY-ND
# Short label for the Creative Commons Attribution-ShareAlike license
CC-BY-SA = CC BY-SA
# Short label for the Creative Commons Zero declaration
CC0 = CC0
CHANGE-APP-LANGUAGE = CHANGE APP LANGUAGE
# Label for a button that changes a selected date
CHANGE-DATE = CHANGE DATE
# Label for a button that changes a selected date
Change-date = Change date
# Label for a button that changes a selected end date
CHANGE-END-DATE = CHANGE END DATE
# Label for a button that changes a selected end date
Change-end-date = Change end date
# Accessibility label for a button that allows users to sort observations
Change-observations-sort-order = Change observations sort order
Change-project = Change project
# Accessibility label for a button that allows users to sort taxa
Change-species-sort-order = Change species sort order
# Label for a button that changes a selected start date
CHANGE-START-DATE = CHANGE START DATE
# Label for a button that changes a selected start date
Change-start-date = Change start date
Change-taxon = Change taxon
Change-user = Change user
# Label for a button that cycles through zoom levels for the camera
Change-zoom = Change zoom
# Notification that appears after pressing the reset password button
CHECK-YOUR-EMAIL = CHECK YOUR EMAIL!
Choose-a-date = Choose a date
Choose-a-date-time = Choose a date & time
# Button on the advanced search screen that opens the list of saved searches
CHOOSE-A-SAVED-SEARCH = CHOOSE A SAVED SEARCH
Choose-a-time = Choose a time
# Label for a text input field during sign up to choose a username
CHOOSE-A-USERNAME = CHOOSE A USERNAME
# Accessibility hint for a button that chooses a taxon
Chooses-taxon = Chooses taxon
# Accessibility hint for button that chooses the best suggestion among a list of suggested
# taxa for an identification
Chooses-top-taxon = Chooses top taxon
# Title of a camera tip about crustaceans
Claws-and-legs = Claws and legs
# Tips how to take good photos
Clear-photo-of-a-single-living-thing = Clear photo of a single living thing
# Label for a button that closes a window or popup
Close = Close
# Accessibility label for a button that closes the permission request screen
Close-permission-request-screen = Close permission request screen
# Label for a button that closes a search interface
Close-search = Close search
# Body of the camera tip "Antennae, legs, and wings" for insects
Close-ups-of-these-including-the-veins-on-clear-wings-help-identifiers-sort-out-similar-groups = Close-ups of these, including the veins on clear wings, help identifiers sort out similar groups.
# Accessibility hint for button that closes the explanation card
Closes-explanation = Closes explanation
# Accessibility hint for button that closes the introductory slides that
# appear when you first install the app
Closes-introduction = Closes introduction
# Accessibility hint for button that closes the help that
Closes-withdraw-id-sheet = Closes "Withdraw ID" sheet
# Heading for a section that describes people and organizations that
# collaborate with iNaturalist
COLLABORATORS = COLLABORATORS
Collection-and-Umbrella-Projects = Collection & Umbrella Projects
Collection-Project = Collection Project
# Title of a camera tip about birds
Colors-and-markings = Colors and markings
# Title of a camera tip about fishes
Colors-and-patterns = Colors and patterns
# Button that combines multiple photos into a single observation
Combine-Photos = Combine Photos
# Title for a form that let's you enter a comment
COMMENT = COMMENT
# Label for a button that shows options for a comment
Comment-options = Comment options
# Label for a setting that shows the common name first
Common-Name-Scientific-Name = Common Name (Scientific Name)
# Tips how to take good photos
common-species-are-great-just-make-sure-the-shot-is-as-sharp-as-possible = common species are great! Just make sure the shot is as sharp as possible and focused on one plant or animal.
# Label for section of ObsDetails with community comments and ids
Community-Discussion = Community Discussion
Community-Guidelines = Community Guidelines
COMMUNITY-GUIDELINES = COMMUNITY GUIDELINES
# Label on match screen for how much confidence there is for a suggestion (i.e. 99% confidence)
Confidence--label = Confidence
# Button that confirms a choice the user has made
CONFIRM = CONFIRM
# Join traditional project after choosing curator coordinate access
CONFIRM-AND-JOIN = CONFIRM & JOIN
Congratulations-You-made-your-first-observation = Congratulations! You made your first observation!
# Onboarding carousel header second screen
Connect-with-expert-naturalists = Connect with expert naturalists
Connect-with-other-naturalists = Connect with other naturalists and engage in conversations.
Connection-problem-Please-try-again-later = Connection problem. Please try again later.
CONTACT-SUPPORT = CONTACT SUPPORT
Content-Hidden = Content Hidden
# Continue button in onboarding screen
CONTINUE = CONTINUE
# Notification when coordinates have been copied
Coordinates-copied-to-clipboard = Coordinates copied to clipboard
# Button that copies coordinates to the clipboard
Copy-coordinates = Copy Coordinates
# Right to control copies of a creative work; this string may be used as a
# heading to describe general information about rights, attribution, and
# licensing
Copyright = Copyright
# Error message when no camera can be found
Could-not-find-a-camera-on-this-device = Could not find a camera on this device
Couldnt-create-comment = Couldn't create comment
Couldnt-create-identification-error = Couldn't create identification { $error }
Couldnt-create-identification-unknown-error = Couldn't create identification, unknown error.
CREATE-AN-ACCOUNT = CREATE AN ACCOUNT
Create-observation-with-no-evidence = Create observation with no evidence
# Button on Suggestions, shown when there are no suggestions, that opens the
# photo cropper so the photo can be cropped
CROP-PHOTO = CROP PHOTO
# Accessibility label for buttons that open the photo cropper, in the photo
# viewer and on Suggestions
Crop-photo = Crop photo
# Heading of a section of camera tips about crustaceans
Crustaceans = Crustaceans
DATA-QUALITY = DATA QUALITY
DATA-QUALITY-ASSESSMENT = DATA QUALITY ASSESSMENT
Data-quality-assessment-can-taxon-still-be-confirmed-improved-based-on-the-evidence = Based on the evidence, can the Community Taxon still be improved?
Data-quality-assessment-community-taxon-species-level-or-lower = Community taxon at species level or lower
# Data Quality Assessment section label: whether or not the observation date is accurate
Data-quality-assessment-date-is-accurate = Date is accurate
# Data Quality Assessment section label: whether or not the observation date was specified
Data-quality-assessment-date-specified = Date specified
Data-quality-assessment-description-casual = This observation has not met the conditions for Research Grade status.
Data-quality-assessment-description-needs-id = This observation has not yet met the conditions for Research Grade status:
# Data Quality Assessment explanation when quality is Research Grade
Data-quality-assessment-description-research = It can now be used for research and featured on other websites.
# Data Quality Assessment metric
Data-quality-assessment-evidence-of-organism = Evidence of organism
# Data Quality Assessment metric
Data-quality-assessment-has-photos-or-sounds = Has Photos or Sounds
# Data Quality Assessment metric
Data-quality-assessment-id-supported-by-two-or-more = Has ID supported by two or more
# Data Quality Assessment metric
Data-quality-assessment-location-is-accurate = Location is accurate
# Data Quality Assessment metric
Data-quality-assessment-location-specified = Location specified
# Data Quality Assessment metric
Data-quality-assessment-organism-is-wild = Organism is wild
# Data Quality Assessment metric
Data-quality-assessment-recent-evidence-of-organism = Recent evidence of an organism
# Data Quality Assessment metric
Data-quality-assessment-single-subject = Evidence related to a single subject
# Data Quality Assessment description of the final quality grade when Casual
Data-quality-assessment-title-casual = This observation is Casual Grade
# Data Quality Assessment description of the final quality grade when Needs ID
Data-quality-assessment-title-needs-id = This observation Needs ID
# Data Quality Assessment description of the final quality grade when Research Grade
Data-quality-assessment-title-research = This observation is Research Grade!
DATE = DATE
# label in project requirements
Date = Date
# Label for observations sort order, default option
Date-Added-Newest-Default = Date Added: Newest (Default)
# Label for observations sort order
Date-Added-Oldest = Date Added: Oldest
# Date formatting using date-fns
# Used for things like User Profile join date
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
date-format-long = PP
# Used when displaying a relative time - in this case, shows only month+year (same year) - e.g. Jul 3
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
date-format-month-day = MMM d
# Use when only showing an observations month and year
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
date-format-month-year = MMM yyyy
# Short date, e.g. on notifications from over a year ago
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
date-format-short = M/d/yy
DATE-OBSERVED = DATE OBSERVED
Date-observed = Date observed
Date-observed-header-short = Observed
# Label for observations or species sort order
Date-Observed-Newest = Date Observed: Newest
DATE-OBSERVED-NEWEST = DATE OBSERVED - NEWEST TO OLDEST
# Label for observations or species sort order
Date-Observed-Oldest = Date Observed: Oldest
DATE-OBSERVED-OLDEST = DATE OBSERVED - OLDEST TO NEWEST
# Label for controls over a range of dates
Date-Range = Date Range
# Label for controls over a range of dates
DATE-RANGE = DATE RANGE
# Express a date range. d1 and d2 can be any expression of dates
date-to-date = { $d1 } - { $d2 }
DATE-UPLOADED = DATE UPLOADED
Date-uploaded = Date uploaded
Date-uploaded-header-short = Uploaded
DATE-UPLOADED-NEWEST = DATE UPLOADED - NEWEST TO OLDEST
DATE-UPLOADED-OLDEST = DATE UPLOADED - OLDEST TO NEWEST
Date-uploaded-on-header-short = Uploaded on:
# Used when displaying a relative time - in this case, X days ago (e.g. 3d = 3 days ago)
datetime-difference-days = { $count }d
# Used when displaying a relative time - in this case, X hours ago (e.g. 3h = 3 hours ago)
datetime-difference-hours = { $count }h
# Used when displaying a relative time - in this case, X minutes ago (e.g. 3m = 3 minutes ago)
datetime-difference-minutes = { $count }m
# Used when displaying a relative time - in this case, X weeks ago (e.g. 3w = 3 weeks ago)
datetime-difference-weeks = { $count }w
# Longer datetime, e.g. when editing an observation
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
datetime-format-long = Pp
# Longer datetime with time zone, e.g. when editing an observation and we know
# the time zone See complete list of formatting styles at
# https://date-fns.org/v3.6.0/docs/format and time zone formatting
# characters at
# https://github.com/marnusw/date-fns-tz?tab=readme-ov-file#formatintimezone
datetime-format-long-with-zone = Pp (zzz)
# Medium-length datetime with time zone, e.g. the sample observation in
# onboarding. See complete list of formatting styles at
# https://date-fns.org/v3.6.0/docs/format and time zone formatting
# characters at
# https://github.com/marnusw/date-fns-tz?tab=readme-ov-file#formatintimezone
datetime-format-medium-with-zone = PP · p zzz
# Shorter datetime, e.g. on observation detail view
# See complete list of formatting styles: https://date-fns.org/v3.6.0/docs/format
datetime-format-short = M/d/yy h:mm a
# Shorter datetime with time zone, e.g. on observation detail view
# See complete list of formatting styles at
# https://date-fns.org/v3.6.0/docs/format and time zone formatting
# characters at
# https://github.com/marnusw/date-fns-tz?tab=readme-ov-file#formatintimezone
datetime-format-short-with-zone = M/d/yy h:mm a zzz
# Month of December
December = December
DELETE = DELETE
Delete-all-observations = Delete all observations
Delete-comment = Delete comment
DELETE-COMMENT--question = DELETE COMMENT?
# Button that deletes the current observation in a batch of several observations
Delete-current-observation = Delete current observation
# Button that deletes an observation
Delete-observation = Delete observation
DELETE-OBSERVATION--question = DELETE OBSERVATION?
# Button label or accessibility label for an element that deletes a photo
Delete-photo = Delete photo
# Accessibility label for the control that deletes a saved search
Delete-saved-search = Delete saved search
Delete-sound = Delete sound
# Shows the progress of deletions for X of Y observations, but omits the
# word "observations" so the message won't get cut off on small screens
# Deleting-x-of-y = Deleting { $currentDeleteCount } of { $total }
Deleting-x-of-y--observations =
    Deleting { $currentDeleteCount } { $total ->
        [one] of { $total }
       *[other] of { $total } observations
    }
# Shows the number of observations a user is currently deleting out of total on my observations page
Deleting-x-of-y-observations-2 =
    Deleting { $currentDeleteCount } { $total ->
        [one] observation
       *[other] of { $total } observations
    }
# Label for section of ObsDetails with information about copyright, upload date, etc.
Details = Details
# Tab label or section title for content that describes further details, e.g.
# the details of an observation
DETAILS = DETAILS
Device-storage-full = Device storage full
Device-storage-full-description = iNaturalist may not be able to save your photos or may crash.
# Button that disables the camera's flash
Disable-flash = Disable flash
# Button that disables the camera to use location for suggestions
Disable-location = Disable location
# Disagreement notice with an identificaiton, <0/> will get replaced by a
# taxon name
Disagreement = *@{ $username } disagrees this is <0/>
# Button that discards changes or an item, e.g. a photo
DISCARD = DISCARD
# Button that discards all items, e.g. imported photos
DISCARD-ALL = DISCARD ALL
# Button that discards changes
DISCARD-CHANGES = DISCARD CHANGES
DISCARD-FILTER-CHANGES = DISCARD FILTER CHANGES
DISCARD-MEDIA--question = DISCARD MEDIA?
DISCARD-OBSERVATION = DISCARD OBSERVATION
DISCARD-PHOTOS--question = DISCARD PHOTOS?
# Label for a button that discards a sound recording
DISCARD-RECORDING = DISCARD RECORDING
# Header of a popup confirming that the user wants to discard a sound
# recording
DISCARD-SOUND--question = DISCARD SOUND?
DISCARD-X-OBSERVATIONS =
    { $count ->
        [one] DISCARD OBSERVATION
       *[other] DISCARD { $count } OBSERVATIONS
    }
# Onboarding header (underneath the logo)
DISCOVER-NATURE-AROUND-YOU = DISCOVER NATURE AROUND YOU
# Label for a button that dismisses announcements
Dismiss-announcement = Dismiss announcement
Do-you-know-what-group-this-is-in = Do you know what group this is in?
# Curator hidden-coordinate access when joining a traditional project
Do-you-want-private-coordinates-visible-to-curators = Do you want to make your private/obscured observation coordinates visible to the project curators?
DONATE = DONATE
DONATE-TO-INATURALIST = DONATE TO INATURALIST
# Label for a button the user taps when a task is complete
DONE = DONE
# Body of the camera tip "Stay safe" for reptiles
Dont-handle-or-corner-the-animal-A-photo-from-a-safe-distance-is-still-useful-even-if-its-not = Don't handle or corner the animal. A photo from a safe distance is still useful, even if it's not perfect.
Dont-have-an-account = <0>Don't have an account? </0><1>Sign up</1>
# Body of the camera tip "Leave it where you found it" for crustaceans
Dont-pry-crabs-off-rocks-If-you-lift-a-rock-to-look-underneath-put-it-back-gently = Don't pry crabs off rocks. If you lift a rock to look underneath, put it back gently.
During-app-start-no-model-found = During app start there was no computer vision model found. There will be no AI camera.
# Heading of a section of camera tips about echinoderms
Echinoderms = Echinoderms
# Button for editing something
Edit = Edit
EDIT-COMMENT = EDIT COMMENT
Edit-comment = Edit comment
# Label for button that edits an identification
Edit-identification = Edit identification
EDIT-LOCATION = EDIT LOCATION
# Label for interactive element that takes you to a location choosing screen
Edit-location = Edit location
# Traditional project membership: edit curator access to hidden observation coordinates (not device GPS)
EDIT-LOCATION-PERMISSIONS = EDIT LOCATION PERMISSIONS
Edit-Observation = Edit Observation
Edit-your-profile-change-your-settings = Edit your profile, change your notifications settings, and manage all other parts of your account.
# Accessibility hint for button that edits an observation's taxon
Edits-this-observations-taxon = Edits this observation's taxon
EDUCATORS = EDUCATORS
EMAIL = EMAIL
EMAIL-DEBUG-LOGS = EMAIL DEBUG LOGS
# Common name of the frog Espadarana prosoblepon, shown in the sample
# observation on the onboarding observation story screen
Emerald-Glass-Frog = Emerald Glass Frog
# Button that enables the camera's flash
Enable-flash = Enable flash
# Button that enables the camera to use location for suggestions
Enable-location = Enable location
# Button that subscribes the user to notifications for an observation
Enable-notifications = Enable notifications
# Indicates a species only occurs in a specific place
Endemic = Endemic
# TODO this and many other uses of placeables are not currently translatable
# without knowing the vowel/consonant state of the first letter of the
# placeable
Endemic-to-place = Endemic to { $place }
Enter-a-number = Enter a number
Enter-a-response = Enter a response
# Title for a section describing an error
Error = Error
ERROR = ERROR
ERROR-LOADING-DQA = ERROR LOADING IN DQA
# Title of dialog or section describing an error
Error-title = Error
ERROR-VOTING-IN-DQA = ERROR VOTING IN DQA
Error-voting-in-DQA-description = Your vote may not have been cast in the DQA. Check your internet connection and try again.
# Label in project requirements for a requirement related to Establishment
# Means, e.g. if a project only allowed observations of invasive species
Establishment = Establishment
# Header for a section describing how a taxon arrived in a given place
ESTABLISHMENT-MEANS = ESTABLISHMENT MEANS
# Onboarding observation story screen: encouragement shown above the Continue button
Even-a-photo-of-something-commonly-seen-in-your-area-can-help-science = Even a photo of something commonly seen in your area can help science!
Every-observation-needs = Every observation needs a location, date, and time to be helpful to identifiers. You can edit geoprivacy if you’re concerned about location privacy.
# Onboarding observation story screen: headline. The word "observation" is
# underlined for emphasis
Every-observation-tells-a-story = <0>Every </0><1>observation</1><0> tells a story.</0>
Every-time-a-collection-project = Every time a collection project's page is loaded, iNaturalist will perform a quick search and display all observations that match the project's requirements. It is an easy way to display a set of observations, such as for a class project, a park, or a bioblitz without making participants take the extra step of manually adding their observations to a project.
EVIDENCE = EVIDENCE
# Tips how to take good photos
Evidence-is-ok = Evidence is ok!
Exact-Date = Exact Date
EXACT-DATE = EXACT DATE
except = except
# Button confirming the user wants to leave onboarding sign-up
EXIT = EXIT
# Header of the sheet shown when closing an onboarding sign-up step
Exit-signup--question = Exit signup?
EXPAND-MAP = EXPAND MAP
# Onboarding carousel second screen description
Experts-help-verify-and-improve-IDs = Experts help verify and improve IDs
Explore = Explore
# Title of a camera tip about arachnids
Eyes-and-face = Eyes and face
# Title of a camera tip about mammals
Face-ears-and-markings = Face, ears, and markings
Failed-to-delete-sound = Failed to delete sound
# Error message with log in fails
Failed-to-log-in = Failed to log in
# Header for featured projects
FEATURED = FEATURED
# Month of February
February = February
FEEDBACK = FEEDBACK
Feedback-Submitted = Feedback Submitted
Fetching-location = Fetching location...
Filter = Filter
FILTER-BY-A-PROJECT = FILTER BY A PROJECT
FILTER-BY-A-USER = FILTER BY A USER
Filter-by-observed-between-dates = Filter by observations observed between two specific dates
Filter-by-observed-during-months = Filter by observations observed during specific months
Filter-by-observed-on-date = Filter by observations observed on a specific date
Filter-by-uploaded-between-dates = Filter by observations uploaded between two specific dates
Filter-by-uploaded-on-date = Filter by observations uploaded on a specific date
Filters = Filters
# Accessibility hint for the "Worldwide" default option in the location search
Filters-observations-to-anywhere-in-the-world = Filters observations to anywhere in the world.
# Accessibility hint for the "Nearby" default option in the location search
Filters-observations-to-your-current-location = Filters observations to your current location.
# Display name for the iconic taxa category for actinopterygii
Fish = Fish
# Heading of a section of camera tips about fishes
Fishes = Fishes
# Status when an item has been flagged
Flagged = Flagged
Flash = Flash
# Label for a button that toggles between the front and back cameras
Flip-camera = Flip camera
# Title of a camera tip about plants
Flowers-fruit-or-seeds = Flowers, fruit, or seeds
FOLLOW = FOLLOW
# Subtitle for a screen showing the list of people a user is following
FOLLOWING-X-PEOPLE =
    { $count ->
        [one] FOLLOWING { $count } PERSON
       *[other] FOLLOWING { $count } PEOPLE
    }
# Body of the camera tip "Host plant" for insects
For-caterpillars-and-other-plant-feeders-include-a-photo-of-the-plant-theyre-on = For caterpillars and other plant-feeders, include a photo of the plant they're on.
For-most-other-projects-observations-will-automatically-be-included = For most other projects, observations that meet project requirements will automatically be included in projects.
# Body of the camera tip "No shell? Show the body!" for mollusks
For-slugs-photograph-the-right-side-where-the-breathing-hole-is = For slugs, photograph the right side, where the breathing hole is.
# Body of the camera tip "Eyes and face" for arachnids
For-spiders-try-a-head-on-shot-The-way-the-eyes-are-arranged-can-help-identify-the-family = For spiders, try a head-on shot. The way the eyes are arranged can help identify the family.
# Forgot password link
Forgot-Password = Forgot Password
# Onboarding welcome screen: subtitle describing iNaturalist
Free-non-profit-community-powered = Free, non-profit, community-powered.
# Display name for the iconic taxa category for fungi
Fungi = Fungi
GEOPRIVACY = GEOPRIVACY
Geoprivacy-status = Geoprivacy: { $status }
# Onboarding message describing one of the reasons to use iNat
Get-an-instant-ID-of-any-plant-animal-fungus = Get an instant ID of any plant, animal, or fungus
# Body of the camera tip "Spines and texture" for echinoderms
Get-close-ups-of-the-surface-Small-details-can-separate-similar-sea-stars-and-urchins = Get close-ups of the surface. Small details can separate similar sea stars and urchins.
Get-feedback-from-naturalists-and-experts-who-will-help-verify = Get feedback from naturalists and experts who will help verify and refine your identifications.
# Body of the camera tip "Face, ears, and markings" for mammals
Get-images-of-any-markings-or-patterns-and-the-ear-shape-if-you-can-Keep-your-distance = Get images of any markings or patterns, and the ear shape if you can. Keep your distance!
# Onboarding welcome screen: button that starts the introduction to iNaturalist
GET-STARTED = GET STARTED
# Body of the camera tip "Head from top and side" for amphibians
Get-the-eyes-snout-and-any-markings-in-the-shot = Get the eyes, snout, and any markings in the shot.
# Body of the camera tip "Head close-up" for fishes
Get-the-mouth-eyes-and-any-markings-on-the-head = Get the mouth, eyes, and any markings on the head.
# Preceded by the fragment, "By uploading your observation to iNaturalist, you can:"
Get-your-identification-verified-by-real-people = Get your identification verified by real people in the iNaturalist community
# Label for button that returns to the previous screen
Go-back = Go back
Google-Play-Services-Not-Installed = Google Play Services Not Installed
# Text for a button that asks the user to grant permission
GRANT-PERMISSION = GRANT PERMISSION
# Title of a screen asking for permission
Grant-Permission-title = Grant Permission
Group-Photos = Group Photos
# Onboarding for users learning to group photos in the camera roll
Group-photos-onboarding = Group photos into observations– make sure there is only one species per observation
# Title of a camera tip about birds
Head-beak-and-body = Head, beak, and body
# Title of a camera tip about fishes
Head-close-up = Head close-up
# Title of a camera tip about amphibians
Head-from-top-and-side--amphibians = Head from top and side
# Title of a camera tip about reptiles
Head-from-top-and-side--reptiles = Head from top and side
HELP = HELP
Help-create-Research-Grade-data-used-in-science-and-conservation = Help create Research Grade data used in science and conservation.
# Onboarding message describing one of the reasons to use iNat
Help-protect-species = Help protect species
Help-us-translate-the-app = Help us translate the app!
# Onboarding location permission screen: a reason to allow location access
Help-you-find-species-nearby = Help you find species nearby
# Onboarding location permission screen: a reason to allow location access
Helps-with-science-and-community = Helps with science and community
Hide = Hide
Highest = Highest
HIGHEST-RANK = HIGHEST RANK
# Title of a camera tip about insects
Host-plant = Host plant
# Tips how to take good photos
HOW-TO-MAKE-A-GOOD-OBSERVATION = HOW TO MAKE A GOOD OBSERVATION
# Heading in the camera tips sheet above what makes a good observation
How-to-make-a-good-observation = How to make a good observation
I-agree-to-the-Terms-of-Use = <0>I agree to the Terms of Use and Privacy Policy, and I have reviewed the Community Guidelines (</0><1>required</1><0>).</0>
# Onboarding welcome screen: button that skips the introduction and opens Log In
I-ALREADY-HAVE-AN-ACCOUNT = I ALREADY HAVE AN ACCOUNT
Iconic-taxon-name = Iconic taxon name: { $iconicTaxon }
ID-in-Camera = ID in Camera
ID-Suggestions = ID Suggestions
# Identification Status
ID-Withdrawn = ID Withdrawn
IDENTIFICATION = IDENTIFICATION
# Header for a project rule requiring an observation to be identified
Identification--project-rule = Identification
# Accessibility label for a button that shows options for an identification
Identification-options = Identification options
IDENTIFICATIONS-WITHOUT-NUMBER =
    { $count ->
        [one] IDENTIFICATION
       *[other] IDENTIFICATIONS
    }
Identifiers = Identifiers
# Body of the camera tip "If you can, the feet!" for amphibians
Identifiers-sometimes-count-toes-so-try-to-show-the-feet-If-that-would-disturb-the-animal-skip-it = Identifiers sometimes count toes, so try to show the feet. If that would disturb the animal, skip it!
# Short for: Identify with AI. Label for a button that will load identifications for a given photo/sound
IDENTIFY = IDENTIFY
# Title of screen asking for permission to access the camera
Identify-organisms-in-real-time-with-your-camera = Identify organisms in real time with your camera
# Onboarding slides
Identify-species-anywhere = Identify species anywhere
If-an-account-with-that-email-exists = If an account with that email exists, we've sent password reset instructions to your email.
If-the-only-reason-youre-leaving-is-to-stop-project-curators = If the only reason you're leaving is to stop project curators from viewing your hidden coordinates.
# Body of the camera tip "Flowers, fruit, or seeds" for plants
If-the-plant-has-any-get-a-close-up-Identifiers-often-need-these-to-name-the-species = If the plant has any, get a close-up. Identifiers often need these to name the species.
# Title of a camera tip about amphibians
If-you-can-the-feet = If you can, the feet!
# Body of an error alert when signing in with a third party fails (e.g. Apple, Google)
If-you-have-an-existing-account-try-sign-in-reset = If you have an existing iNat account, try signing in with your username and password, or try resetting your password using the email address associated with your account.
If-you-save-this-observation-and-upload-it-to-iNaturalist = If you save this observation and upload it to iNaturalist, other people may be able to help identify it.
If-you-want-to-collate-compare-promote = If you want to collate, compare, or promote a set of existing projects, then an Umbrella project is what you should use. For example the 2018 City Nature Challenge, which collated over 60 projects, made for a great landing page where anyone could compare and contrast each city's observations. Both Collection and Traditional projects can be used in an Umbrella project, and up to 500 projects can be collated by an Umbrella project.
If-youre-an-experienced-user-try-switching-to-Advanced-Mode = You have uploaded more than 100 observations. Try Advanced Mode for more ways to add and manage observations.
If-youre-seeing-this-error = If you're seeing this and you're online, iNat staff have already been notified. Thanks for finding a bug! If you're offline, please take a screenshot and send us an email when you're back on the Internet.
IGNORE-LOCATION = IGNORE LOCATION
# Button to stop recieving notifications about observation
Ignore-notifications = Ignore notifications
Ignoring-location = Ignoring location
Import-Photos-From = Import Photos From
# Shows the number of observations a user is about to import
IMPORT-X-OBSERVATIONS =
    IMPORT { $count ->
        [one] 1 OBSERVATION
       *[other] { $count } OBSERVATIONS
    }
# Title of screen asking for permission to access location
Improve-suggestions-by-using-your-location = Improve suggestions by using your location
IMPROVE-THESE-SUGGESTIONS-BY-USING-YOUR-LOCATION = IMPROVE THESE SUGGESTIONS BY USING YOUR LOCATION
# Identification category
improving--identification = Improving
# Accessibility label for the iNaturalist logo
iNaturalist = iNaturalist
INATURALIST-ACCOUNT-SETTINGS = INATURALIST ACCOUNT SETTINGS
iNaturalist-AI-Camera = iNaturalist AI Camera
iNaturalist-Blog = iNaturalist Blog
iNaturalist-can-use-your-location-to-give-you-better-identification-suggestions = iNaturalist can use your location to give you better identification suggestions. We also use it to help you find species seen nearby. Sharing your location makes it easier to create useful data for science.
INATURALIST-COMMUNITY = INATURALIST COMMUNITY
INATURALIST-FORUM = INATURALIST FORUM
iNaturalist-has-no-ID-suggestions-for-this-photo = iNaturalist has no ID suggestions for this photo.
INATURALIST-HELP-PAGE = INATURALIST HELP PAGE
# Onboarding location permission screen: headline
iNaturalist-helps-you-discover-your-local-nature = iNaturalist helps you discover your local nature, wherever in the world you are!
iNaturalist-helps-you-identify = iNaturalist helps you identify the plants and animals around you while generating data for science and conservation. Get connected with a community of millions scientists and naturalists who can help you learn more about nature!
iNaturalist-identification-suggestions-are-based-on = iNaturalist's identification suggestions are based on observations and identifications made by the iNaturalist community, including { $user1 }, { $user2 }, { $user3 }, and many others.
iNaturalist-is-a-501 = iNaturalist is a 501(c)(3) non-profit in the United States of America (Tax ID/EIN 92-1296468).
iNaturalist-is-loading-ID-suggestions = iNaturalist is loading ID suggestions...
iNaturalist-is-supported-by = iNaturalist is supported by an independent, 501(c)(3) nonprofit organization based in the United States of America. The iNaturalist platform includes this app, Seek by iNaturalist, the iNaturalist website, and more.
iNaturalist-is-supported-by-our-community = iNaturalist is supported by our amazing community. From everyday naturalists who add observations and identifications, to curators who manage our taxonomy and help with moderation, to the volunteer translators who make iNaturalist more accessible to worldwide audiences, to our community-based donors, we are extraordinarily grateful to all the people in our community who make iNaturalist the platform it is.
iNaturalist-mission-is-to-connect = iNaturalist's mission is to connect people to nature and advance biodiversity science and conservation.
INATURALIST-MISSION-VISION = INATURALIST'S MISSION & VISION
INATURALIST-NETWORK = INATURALIST NETWORK
INATURALIST-SETTINGS = INATURALIST SETTINGS
# Label for the role a user plays on iNaturalist, e.g. "INATURALIST STAFF"
# or "INATURALIST CURATOR". Since the name "INATURALIST" should not be
# translated or locally it is inserted as a variable here, but it will always
# be "INATURALIST"
INATURALIST-STAFF = { $inaturalist } STAFF
INATURALIST-STORE = INATURALIST STORE
INATURALIST-TEAM = INATURALIST TEAM
iNaturalists-apps-are-designed-and-developed-3 = iNaturalist's apps are designed, developed, and supported by the iNaturalist team: Yaron Budowski, Amanda Bullington, Tony Iwane, Johannes Klein, Patrick Leary, Joanne Lin, Scott Loarie, Abhas Misraraj, Sylvain Morin, Carrie Seltzer, Alex Shepard, Thea Skaff, Angie Ta, Ken-ichi Ueda, Kirk van Gorkom, Jason Walthall, & Jane Weeden.
iNaturalists-vision-is-a-world = iNaturalist's vision is a world where everyone can understand and sustain biodiversity through the practice of observing wild organisms and sharing information about them.
# Body of the camera tip "Whole body from the side" for fishes
Include-every-fin-and-the-tail-spread-if-you-can-For-flat-fish-like-rays-shoot-from-above-instead = Include every fin and the tail, spread if you can. For flat fish like rays, shoot from above instead.
# Body of the camera tip "Web, burrow, or surroundings" for arachnids
Include-photos-of-the-web-burrow-or-where-you-found-it = Include photos of the web, burrow, or where you found it.
# Display name for the iconic taxa category for insecta
Insects = Insects
# Title for dialog telling the user that an Internet connection is required
Internet-Connection-Required = Internet Connection Required
Intl-number = { $val }
Introduced = Introduced
Introduced-to-place = Introduced to { $place }
# Onboarding Impact screen: title of a story about an invasive lace bug found
# in London
Invasive-lace-bug-species-spotted-in-a-new-location-by-London-bus-commuter = Invasive lace bug species spotted in a new location by London bus commuter
It-can-now-be-shared-for-use-in-research = It can now be shared for use in research
# Onboarding Research Grade screen: checklist item completing "Your
# observation can become Research Grade when:". Text in <1> tags is bold
it-has-a-photo-or-sound-date-and-location = <0>it has a </0><1>photo or sound</1><0>, </0><1>date</1><0>, and </0><1>location</1>
It-may-take-up-to-an-hour-to-remove-content = It may take up to an hour to completely delete all associated content
# Label for suggested list of organisms from computer vision in the Match screen new user flow
It-might-also-be = It might also be
# Label for suggested list of organisms from computer vision in the Match screen new user flow when there is no top suggestion
It-might-be-one-of-these = It might be one of these
# Onboarding Research Grade screen: checklist item completing "Your
# observation can become Research Grade when:". Text in <1> tags is bold
it-passes-iNaturalists-standards-for-good-data = <0>it passes iNaturalist's standards for </0><1>good data</1>
# Month of January
January = January
JOIN = JOIN
# Subheader under logo on sign up screen
Join-a-global-community-for-nature = Join a global community for nature
JOIN-PROJECT = JOIN PROJECT
# Asking for confirmation if the user wants to join this project
JOIN-PROJECT--question = JOIN PROJECT?
# Header for joined projects
JOINED = JOINED
# Shows date user joined iNaturalist on user profile
Joined-date = Joined: { $date }
# Subtitle for a screen showing projects a user has joined
JOINED-X-PROJECTS =
    { $count ->
        [one] JOINED { $count } PROJECT
       *[other] JOINED { $count } PROJECTS
    }
JOURNAL-POST = JOURNAL POST
JOURNAL-POSTS-WITHOUT-NUMBER =
    { $count ->
        [one] JOURNAL POST
       *[other] JOURNAL POSTS
    }
# Month of July
July = July
# Month of June
June = June
Just-make-sure-the-organism-is-wild = Just make sure the organism is wild (not a pet, zoo animal, or garden plant)
# Onboarding location permission screen: introduces a list of reassurances about how location is used
Just-so-you-know = Just so you know:
KEEP-EDITING = KEEP EDITING
Keep-in-mind-that-project-curators = Keep in mind that project curators will still be able to add your observations to their project unless you change your account settings.
# Title of a camera tip about birds
Keep-it-sharp = Keep it sharp
# Title of a camera tip about echinoderms
Keep-it-underwater = Keep it underwater
# Display name for the iconic taxa category chromista
Kelp-and-Diatoms = Kelp & Diatoms
# Shows date user last active on iNaturalist on user profile
Last-Active-date = Last Active: { $date }
# Latitude, longitude on a single line
Lat-Lon = { NUMBER($latitude, maximumFractionDigits: 6) }, { NUMBER($longitude, maximumFractionDigits: 6) }
# Latitude, longitude, and accuracy on a single line
Lat-Lon-Acc = Lat: { NUMBER($latitude, maximumFractionDigits: 6) }, Lon: { NUMBER($longitude, maximumFractionDigits: 6) }, Acc: { $accuracy }
# Identification category
leading--identification = Leading
# Common name of the beetle family Chrysomelidae, shown in the sample activity
# feed on the onboarding community identification screen
Leaf-Beetles = Leaf Beetles
Learn-from-people-who-verify-and-refine-your-identifications = Learn from people who verify and refine your identifications.
Learn-More = Learn More
LEARN-MORE-ABOUT-THIS-GROUP = LEARN MORE ABOUT THIS GROUP
LEARN-MORE-ABOUT-THIS-SPECIES = LEARN MORE ABOUT THIS SPECIES
# Label for species sort order
Least-Observed = Least Observed
LEAVE = LEAVE
# Title of a camera tip about crustaceans
Leave-it-where-you-found-it = Leave it where you found it
LEAVE-PROJECT = LEAVE PROJECT
# Asking for confirmation if the user wants to leave this project
LEAVE-PROJECT--question = LEAVE PROJECT?
LEAVE-US-A-REVIEW = LEAVE US A REVIEW!
# Traditional project leave: keep observations in project
Leave-your-observations-in-this-project = Leave your observations in this project
# Traditional project leave: keep observations but revoke hidden coordinate access
Leave-your-observations-revoke-hidden-coordinates = Leave your observations in this project but prevent curators from viewing their hidden coordinates
# Title of a camera tip about plants
Leaves = Leaves
# Heading of the onboarding sign-up email step
Lets-create-your-profile = Let’s create your profile
Lets-reset-your-password = Let’s reset your password.
Licenses = Licenses
Loading-iNaturalists-AI-Camera = Loading iNaturalist's AI Camera
Loads-content-that-requires-an-Internet-connection = Loads content that requires an Internet connection
# Onboarding Impact screen: title of a story about volunteers in California
# protecting migrating amphibians
Local-volunteers-form-newt-brigade-to-protect-amphibians = Local volunteers form "newt brigade" to protect amphibians migrating across a road
# Onboarding Impact screen: body of a story about volunteers in California
# protecting migrating amphibians
Local-volunteers-in-California-used-iNaturalist = Local volunteers in California used iNaturalist to coordinate protection for newts, frogs, and other amphibians migrating across a busy road.
LOCATION = LOCATION
Location = Location
Location-accuracy-is-too-imprecise = Location accuracy is too imprecise to help identifiers. Please zoom in.
# Header for traditonal projects join flow: curator access to hidden observation coordinates (not device GPS)
LOCATION-PERMISSIONS = LOCATION PERMISSIONS
# Onboarding location permission screen: introduces a list of reasons to allow location access
Location-permissions--onboarding = Location permissions:
# Header for a project rule requiring the observer to let project curators see
# the true locations of their observations
Location-permissions--project-rule = Location permissions
LOCATION-TOO-IMPRECISE = LOCATION TOO IMPRECISE
LOG-IN = LOG IN
LOG-IN-TO-INATURALIST = LOG IN TO INATURALIST
Log-in-to-iNaturalist = Log in to iNaturalist
LOG-OUT = LOG OUT
LOG-OUT--question = LOG OUT?
# Body of the camera tip "Colors and markings" for birds
Look-for-wing-bars-eye-rings-and-patterns-on-the-breast-Similar-species-often-differ-in-just-these = Look for wing bars, eye rings, and patterns on the breast. Similar species often differ in just these spots.
# When the user searches their own observations for something they haven't observed
Looks-like-you-havent-observed-this-yet-time-to-keep-exploring =
    Looks like you haven't observed this yet.
    Time to keep exploring!
Lowest = Lowest
LOWEST-RANK = LOWEST RANK
# Display name for the iconic taxa category for mammalia
Mammals = Mammals
# Project detail section heading when the current user is a member
MANAGE-MEMBERSHIP = MANAGE MEMBERSHIP
MAP = MAP
Map-Area = Map Area
# Month of March
March = March
# Radio button option for navigation flows in Settings
Match-Screen = Match Screen
# Identification category
maverick--identification = Maverick
# Month of May
May = May
MEDIA = MEDIA
# Header for a project rule requiring an observation to have photos or sounds
Media--project-rule = Media
# label in project requirements
Media-Type = Media Type
MEMBERS-WITHOUT-NUMBER =
    { $count ->
        [one] MEMBER
       *[other] MEMBERS
    }
Membership-in-this-project-is-by-invitation-only = Membership in this project is by invitation only. If you'd like to join, please contact one of the curators and request an invitation.
# Accessibility label for a button that opens a menu of options
Menu = Menu
Missing-Date = Missing Date
MISSING-EVIDENCE = MISSING EVIDENCE
MISSING-INFO = MISSING INFO
# Display name for the iconic taxa category for mollusca
Mollusks = Mollusks
Monthly-Donor = Monthly Donor
Months = Months
MONTHS = MONTHS
# Label for section of ObsDetails with information about observation projects, DQA, etc.
More = More
More-info = More info
# Onboarding Impact screen: shown below the headline. Text in <1> tags is bold
More-than-8000-scientific-studies-have-relied-on-iNaturalist = <1>8,000+ scientific studies</1><0> have relied on iNaturalist observations!</0>
MOST-FAVED = MOST FAVED
Most-faved = Most faved
# Label for species sort order, this option is selected by default
Most-Observed-Default = Most Observed (Default)
# Onboarding Impact screen: title of a story about a moth rediscovered in New Zealand
Moth-presumed-extinct-for-decades-rediscovered-by-tourist = Moth presumed extinct for decades rediscovered by tourist
must-be-captive-cultivated = must be captive / cultivated
must-be-georeferenced = must be georeferenced
must-be-identified = must be identified
must-be-in-taxon = must be in taxon { $name }
must-be-observed-in-place = must be observed in { $placeName }
must-be-on-list = must be on list
# Header for a project rule requiring an observation's taxon to be on the
# project's list of taxa
Must-be-on-Project-List--project-rule = Must be on Project List
must-be-verifiable = must be verifiable
must-be-wild = must be wild
must-have-a-photo = must have a photo
must-have-a-sound = must have a sound
must-have-media = must have media
must-have-observation-field-x-filled-out = must have observation field "{ $name }" filled out
# Title for section in Notifications showing notifications about observations
# created by the viewer. Should be 16 characters or fewer or it will be ellipsized.
MY-CONTENT--notifications = MY CONTENT
My-Observations = My Observations
# Label for the bottom tab that shows your observations. Feel free to be
# flexible in translating this to keep it as short as possible. "My
# Observations" would be our preference in English, but it won't really fit,
# so we went with "Me". You have about ~7-20 characters before it gets cut
# off on the smallest screen sizes.
My-Observations--bottom-tab = Me
Native = Native
Native-to-place = Native to { $place }
Navigates-to-AI-camera = Navigates to AI camera
Navigates-to-bulk-importer = Navigates to bulk importer
Navigates-to-camera = Navigates to camera
Navigates-to-explore = Navigates to explore
# Accessibility hint for a journal post in a list of journal posts
Navigates-to-journal-post = Navigates to journal post
Navigates-to-log-in-screen = Navigates to log in screen
# Accessibility hint for the main menu bottom tab
Navigates-to-main-menu = Navigates to main menu.
Navigates-to-notifications = Navigates to notifications
Navigates-to-observation-details = Navigates to observation details screen
Navigates-to-observation-edit-screen = Navigate to observation edit screen
Navigates-to-photo-importer = Navigates to photo importer
Navigates-to-previous-screen = Navigates to previous screen
Navigates-to-project-details = Navigates to project details
Navigates-to-sound-recorder = Navigates to sound recorder
Navigates-to-suggest-identification = Navigates to suggest identification
Navigates-to-taxon-details = Navigates to taxon details
Navigates-to-user-profile = Navigates to user profile
# Label for button that takes you to your observations
Navigates-to-your-observations = Navigates to your observations
# Header or button label for content that is near the user's current location
NEARBY = NEARBY
# Header or button label for content that is near the user's current location
Nearby = Nearby
# Quality grade indicating observation still needs more identifications
Needs-ID--quality-grade = Needs ID
# Heading when creating a new observation
New-Observation = New Observation
# Onboarding Impact screen: title of a story about a new mantis species found in
# Australia
New-praying-mantis-species-discovered-by-woman-walking-in-her-neighborhood = New praying mantis species discovered by woman walking in her neighborhood
# Country name, shown as the location of a story on the onboarding Impact screen
New-Zealand = New Zealand
# Sort order, refers to newest or oldest date
Newest-to-oldest = Newest to oldest
Next-observation = Next observation
# Accessibility label for a button that goes to the next slide on onboarding cards
Next-slide = Next slide
# Onboarding community identification screen: a sample comment someone left on
# the user's observation, complimenting the photo
Nice-shot = Nice shot!
# As a categorical answer to the question presented on joining traditional projects: Do you want private coordinates be shared?
No = No
# Error message when no camera can be found
No-Camera-Available = No Camera Available
# Alert dialog title when attempting to send email but no email is installed
No-email-app-installed = No email app installed
No-email-app-installed-body = If you have another way of sending email, the address is { $address }
No-Location = No Location
No-Media = No Media
# As in a machine learning model that powers automated suggestions
No-model-found = No model found
No-projects-match-that-search = No projects match that search
# Used for explore screen when search params lead to a search with no data
No-results-found-for-that-search = No results found for that search.
No-results-found-try-different-search = No results found. Try a different search or adjust your filters.
# license code
no-rights-reserved-cc0 = no rights reserved (CC0)
# Title of a camera tip about mollusks
No-shell-Show-the-body = No shell? Show the body!
# Displayed in place of positional accuracy when that value is missing
none--accuracy = none
# Option when selecting taxonomic ranks that indicates no rank was selected
NONE--ranks = NONE
# Button in explore filters to search for species or observations NOT by the signed in user
NOT-BY-ME = NOT BY ME
# Error message title when not enough storage space on device, e.g. when the
# disk is full and you try to save a photo
Not-enough-space-left-on-device = Not enough space left on device
# Error message description when not enough storage space on device, e.g. when
# the disk is full and you try to save a photo
Not-enough-space-left-on-device-try-again = There is not enough storage space left on your device to do that. Please free up some space and try again.
# Tips how to take good photos
not-pets-garden-plants-or-zoo-animals-only-things-living-freely = not pets, garden plants, or zoo animals — only things living freely on their own.
# Header for observation description on observation detail
NOTES = NOTES
# Label for section in ObsDetails with notes/description of observation
Notes = Notes
NOTIFICATIONS = NOTIFICATIONS
# Label for the bottom tab that shows notifications. Feel free to be flexible
# in translating this to keep it as short as possible. "Notifications" would
# be our preference in English, but it won't really fit, so we went
# with "Activity". You have about ~7-20 characters before it gets cut off on
# the smallest screen sizes.
Notifications--bottom-tab = Activity
# notification when someone adds a comment to your observation
notifications-user-added-comment-to-observation-by-you = <0>{ $userName }</0> added a comment to an observation by you
# notification when someone adds an identification to your observation
notifications-user-added-identification-to-observation-by-you = <0>{ $userName }</0> added an identification to an observation by you
# notification when someone adds a comment to an observation by someone else
notifications-user1-added-comment-to-observation-by-user2 = <0>{ $user1 }</0> added a comment to an observation by { $user2 }
# notification when someone adds an identification to an observation by
# someone else
notifications-user1-added-identification-to-observation-by-user2 = <0>{ $user1 }</0> added an identification to an observation by { $user2 }
# Month of November
November = November
Obervations-must-be-manually-added = Observations must be manually added to a traditional project, either during the upload stage or after the observation has been shared to iNaturalist. A user must also join a traditional project in order to add their observations to it.
Obscured = Obscured
Observation = Observation
Observation-Attribution = Observation: © { $userName } · { $restrictions }
Observation-Copyright = Observation Copyright: © { $userName } · { $restrictions }
Observation-has-no-photos-and-no-sounds = This observation has no photos and no sounds.
# Displayed when user views an obscured location on the ObsDetail map screen
Observation-location-obscured-randomized-point = This observation’s location is obscured. You are seeing a randomized point within the obscuration polygon.
# Displayed when user views an obscured location of their own observation
Observation-location-obscured-you-can-see-your-own = This observation’s location is obscured. You can always see the location of your own observations.
# Displayed when user views an obscured location of someone else's observation
# when they have permission to view the coordinates
Observation-location-obscured-you-have-permission = This observation’s location is obscured. You have permission to see this location.
# Subtitle on Add to Projects membership rule row (on_list?)
Observation-must-exactly-match = Observation must exactly match one of the taxa on the project's list. Please check the project page on the iNaturalist website for details.
# Label for a menu that shows various actions you can take for an observation
Observation-options = Observation options
OBSERVATION-WAS-DELETED = OBSERVATION WAS DELETED
Observation-with-no-evidence = Observation with no evidence
Observations = Observations
# Description for observations sort order
Observations-added-least-recently-appear-first = Observations added least recently appear first
# Description for observations sort order
Observations-added-recently-appear-first = Observations added recently appear first
Observations-need-location-date--warning = iNaturalist observations need a location and date to be useful to scientists. Please check observations with this icon before uploading.
# Description for observations sort order
Observations-with-the-most-faves-appear-first = Observations with the most faves appear first
# Description for observations sort order
Observations-with-the-most-recent-date-appear-first = Observations with the most recent date appear first
# Description for observations sort order
Observations-with-the-oldest-date-appear-first = Observations with the oldest date appear first
# Might be used when the number is represented using an image or other
# element, not text
OBSERVATIONS-WITHOUT-NUMBER =
    { $count ->
        [one] OBSERVATION
       *[other] OBSERVATIONS
    }
# Text for a button prompting the user to grant access to the camera
OBSERVE-ORGANISMS = OBSERVE ORGANISMS
# This label is used in ObsDetails to describe the observation time
OBSERVED-AT--label = OBSERVED AT
# This label is used in ObsDetails to describe the observation location
OBSERVED-IN--label = OBSERVED IN
observer-must-allow-project-curators-to-view-coordinates = observer must allow project curators to view coordinates
Observers = Observers
# Month of October
October = October
# Onboarding observation story screen: checklist item completing "An
# observation is:". Text in tags is bold
of-one-living-thing = <0>of </0><1>one living thing</1>
Offline-DQA-description = The DQA may not be accurate. Check your internet connection and try again.
Offline-suggestions-may-differ-from-online = Offline suggestions may differ from online suggestions, and taxon images and common names may not load.
# Generic confirmation, e.g. button on a warning alert
OK = OK
# Sort order, refers to newest or oldest date
Oldest-to-newest = Oldest to newest
# Explanation on observation details for an observation with needs ID quality grade
Once-enough-people-agree-on-the-identification = Once enough people agree on the identification, this observation can become research grade.
Once-you-create-and-upload-observations = Once you create & upload observations, other members of our community can add identifications to help your observations reach research grade.
One-or-more-projects-still-need-required-info = One or more projects still need required info. Leave and only the completed ones will be saved.
# Adjective, as in geoprivacy
Open = Open
OPEN-EMAIL = OPEN EMAIL
Open-menu = Open menu.
# Text for a button that opens the operating system Settings app
OPEN-SETTINGS = OPEN SETTINGS
# Accessibility hint for a button that opens a form for adding a comment
Opens-add-comment-form = Opens add comment form.
# Accessibility hint for button that opens the AI camera
Opens-AI-camera = Opens AI camera.
# Accessibility hint for a button that opens a form for editing a comment
Opens-edit-comment-form = Opens edit comment form.
Opens-location-permission-prompt = Opens location permission prompt
# Accessibility hint for search button in Explore header that navigates to the search interface
Opens-search-interface = Opens search interface.
# Accessibility hint for the camera tips button
Opens-tips-for-taking-good-photos = Opens tips for taking good photos.
# Connector placed between any number of alternative project rule sentences, e.g. "must be observed in Germany or must be observed in France"
or--project-rule = or
OR-SIGN-IN-WITH = OR SIGN IN WITH
Or-you-can-try-to-get-a-clearer-photo-by-zooming-in-getting-closer = Or, you can try to get a clearer photo by zooming in, getting closer, or trying a different angle.
# Picker prompt on observation edit
Organism-is-captive = Organism is captive
# Display name for the iconic taxa category for other: anything that doesn't fit into another category
Other = Other
# Display name for the iconic taxa category for animalia: anything that is an animal, but doesn't fit into a tighter category
Other-Animals = Other Animals
OTHER-DATA = OTHER DATA
OTHER-SUGGESTIONS = OTHER SUGGESTIONS
# Tab on notifications showing notifications about content created by others.
# Should be 16 characters or fewer or it will be ellipsized.
OTHERS--notifications = OTHERS
# Onboarding community identification screen: explains the sample activity feed below it
Our-global-community-works-together-to-help-identify-the-species-youre-looking-at = Our global community works together to help identify the species you're looking at.
PASSWORD = PASSWORD
# Title showing user profile details about who a user follows and is following
PEOPLE--title = PEOPLE
# Header for a project rule requiring an observation to have a photo
Photo--project-rule = Photo
Photo-importer = Photo importer
PHOTO-LICENSING = PHOTO LICENSING
# Body of the camera tip "Back of the animal" for amphibians
Photograph-it-from-above-to-show-its-pattern-and-skin-texture = Photograph it from above to show its pattern and skin texture.
# Body of the camera tip "Keep it underwater" for echinoderms
Photograph-it-in-place-Dont-lift-it-out-of-the-water-or-pry-it-off-rocks = Photograph it in place. Don't lift it out of the water or pry it off rocks.
# Body of the camera tip "Body parts and colors" for mollusks
Photograph-tentacles-gills-and-the-foot-Their-colors-matter-for-sea-slugs-squid-and-more = Photograph tentacles, gills, and the foot. Their colors matter for sea slugs, squid, and more.
# Body of the camera tip "Top view" for arachnids
Photograph-the-body-from-above-showing-the-abdomen-and-leg-markings = Photograph the body from above, showing the abdomen and leg markings.
# Body of the camera tip "Underside" for fungi
Photograph-the-gills-pores-or-teeth-under-the-cap-Most-mushrooms-cant-be-identified-without-this = Photograph the gills, pores, or teeth under the cap. Most mushrooms can't be identified without this view.
# Body of the camera tip "Leaves" for plants
Photograph-the-top-and-underside-of-a-leaf-and-where-the-leaves-attach-to-the-stem = Photograph the top and underside of a leaf, and where the leaves attach to the stem.
# Body of the camera tip "Shell from several angles" for mollusks
Photograph-the-top-the-side-and-the-opening-or-hinge-For-chitons-show-the-plates-and-the-band = Photograph the top, the side, and the opening or hinge. For chitons, show the plates and the band around them.
# Body of the camera tip "Back and full body" for reptiles
Photograph-the-whole-animal-from-above-so-its-colors-and-pattern-show = Photograph the whole animal from above so its colors and pattern show.
# Body of the camera tip "Top view" for crustaceans
Photograph-the-whole-body-from-above = Photograph the whole body from above.
Photos = Photos
Photos-you-take-will-appear-here = Photos you take will appear here
# Display name for the iconic taxa category for plantae
Plants = Plants
# Title of screen asking for permission to access the camera when access was denied
Please-allow-Camera-Access = Please allow Camera Access
# Title of screen asking for permission to access location when access was denied
Please-allow-Location-Access = Please allow Location Access
# Title of screen asking for permission to access the microphone when access was denied
Please-allow-Microphone-Access = Please allow Microphone Access
Please-choose-a-different-password = Please choose a different password.
# Error below the email field on sign-up when the address isn't in a valid email format
Please-enter-a-valid-email-address = Please enter a valid email address.
# Title of a screen asking for permission when permission has been denied
Please-Grant-Permission = Please Grant Permission
PLEASE-LOG-IN = PLEASE LOG IN
Please-log-in = Please log in
Please-log-in-again = Please log in again. We occasionally need to refresh your session to clear cached data and make sure the app is working its best.
Please-make-sure-your-password-is-at-least-6-characters = Please make sure your password is at least 6 characters.
Please-try-again-when-you-are-connected-to-the-internet = Please try again when you are connected to the Internet.
Please-try-again-when-you-are-online = Please try again when you are online!
Point-the-camera-at-an-animal-plant-or-fungus = Point the camera at an animal, plant, or fungus
POTENTIAL-DISAGREEMENT = POTENTIAL DISAGREEMENT
Potential-disagreement-description = <0>Is the evidence enough to confirm this is </0><1></1><0>?<0>
Potential-disagreement-disagree = <0>No, but this is a member of </0><1></1>
Potential-disagreement-unsure = <0>I don't know but I am sure this is </0><1></1>
Press-and-hold-to-view-more-options = Press and hold to view more options
Previous-observation = Previous observation
# Accessibility label for a button that goes to the previous slide on onboarding cards
Previous-slide = Previous slide
Privacy-Policy = Privacy Policy
PRIVACY-POLICY = PRIVACY POLICY
Private = Private
# As in an iNat project, a collection of observations or observation search filters
PROJECT = PROJECT
# Heading for administrators on the project detail page
PROJECT-ADMINS = PROJECT ADMINS
Project-Members-Only = Project Members Only
PROJECT-REQUIREMENTS = PROJECT REQUIREMENTS
# Heading for the rules section on the project detail page
PROJECT-RULES = PROJECT RULES
project-start-time-datetime = Start time: { $datetime }
# As in iNat project, collections of observations or observation search filters
PROJECTS = PROJECTS
# As in iNat projects, collections of observations or observation search filters
Projects = Projects
PROJECTS-X = PROJECTS ({ $projectCount })
# Display name for the iconic taxa category for protozoa
Protozoans = Protozoans
# Accessibility label for pull-to-refresh on MyObservations list and grid view
Pull-to-refresh-and-sync-observations = Pull to refresh and sync observations
# Accessibility label for pull-to-refresh on Notifications list
Pull-to-refresh-notifications = Pull to refresh notifications
# Onboarding location permission screen: a reason to allow location access
Quality-data-and-good-identifications = Quality data and good identifications
QUALITY-GRADE = QUALITY GRADE
# label in project requirements
Quality-Grade = Quality Grade
# Screen reader label for the Casual quality grade label
Quality-Grade-Casual--label = Quality Grade: Casual
# Screen reader label for the Needs ID quality grade label
Quality-Grade-Needs-ID--label = Quality Grade: Needs ID
# Screen reader label for the Research quality grade label
Quality-Grade-Research--label = Quality Grade: Research
Ranks-CLASS = CLASS
Ranks-Class = Class
Ranks-COMPLEX = COMPLEX
Ranks-Complex = Complex
Ranks-EPIFAMILY = EPIFAMILY
Ranks-Epifamily = Epifamily
Ranks-FAMILY = FAMILY
Ranks-Family = Family
Ranks-FORM = FORM
Ranks-Form = Form
Ranks-GENUS = GENUS
Ranks-Genus = Genus
Ranks-GENUSHYBRID = GENUSHYBRID
Ranks-Genushybrid = Genushybrid
Ranks-HYBRID = HYBRID
Ranks-Hybrid = Hybrid
Ranks-INFRACLASS = INFRACLASS
Ranks-Infraclass = Infraclass
Ranks-INFRAHYBRID = INFRAHYBRID
Ranks-Infrahybrid = Infrahybrid
Ranks-INFRAORDER = INFRAORDER
Ranks-Infraorder = Infraorder
Ranks-KINGDOM = KINGDOM
Ranks-Kingdom = Kingdom
Ranks-ORDER = ORDER
Ranks-Order = Order
Ranks-PARVORDER = PARVORDER
Ranks-Parvorder = Parvorder
Ranks-PHYLUM = PHYLUM
Ranks-Phylum = Phylum
Ranks-SECTION = SECTION
Ranks-Section = Section
Ranks-SPECIES = SPECIES
Ranks-Species = Species
Ranks-Statefmatter = State of matter
Ranks-STATEOFMATTER = STATE OF MATTER
Ranks-SUBCLASS = SUBCLASS
Ranks-Subclass = Subclass
Ranks-SUBFAMILY = SUBFAMILY
Ranks-Subfamily = Subfamily
Ranks-SUBGENUS = SUBGENUS
Ranks-Subgenus = Subgenus
Ranks-Subkingdom = Subkingdom
Ranks-SUBORDER = SUBORDER
Ranks-Suborder = Suborder
Ranks-SUBPHYLUM = SUBPHYLUM
Ranks-Subphylum = Subphylum
Ranks-SUBSECTION = SUBSECTION
Ranks-Subsection = Subsection
Ranks-SUBSPECIES = SUBSPECIES
Ranks-Subspecies = Subspecies
Ranks-SUBTERCLASS = SUBTERCLASS
Ranks-Subterclass = Subterclass
Ranks-SUBTRIBE = SUBTRIBE
Ranks-Subtribe = Subtribe
Ranks-SUPERCLASS = SUPERCLASS
Ranks-Superclass = Superclass
Ranks-SUPERFAMILY = SUPERFAMILY
Ranks-Superfamily = Superfamily
Ranks-SUPERORDER = SUPERORDER
Ranks-Superorder = Superorder
Ranks-SUPERTRIBE = SUPERTRIBE
Ranks-Supertribe = Supertribe
Ranks-TRIBE = TRIBE
Ranks-Tribe = Tribe
Ranks-VARIETY = VARIETY
Ranks-Variety = Variety
Ranks-ZOOSECTION = ZOOSECTION
Ranks-Zoosection = Zoosection
Ranks-ZOOSUBSECTION = ZOOSUBSECTION
Ranks-Zoosubsection = Zoosubsection
Read-more-on-Wikipedia = Read more on Wikipedia
# Onboarding community identification screen: headline. The word "identify" is
# underlined for emphasis
Real-people-will-identify-your-observation = <0>Real people will </0><1>identify</1><0> your observation.</0>
# Heading above the list of recently used searches
Recent-searches = Recent searches
# Help text for the button that opens the sound recorder
Record-a-sound = Record a sound
# Title of screen asking for permission to access the microphone
Record-animal-sounds = Record animal sounds
# Heading for the sound recorder
RECORD-NEW-SOUND = RECORD NEW SOUND
# Text for a button prompting the user to grant access to the microphone
RECORD-SOUND = RECORD SOUND
# Imperative verb for recording a sound
Record-verb = Record
# Status while recording a sound
Recording-sound = Recording sound
Recording-stopped-Tap-to-play-the-current-recording = Recording stopped. Tap to play the current recording.
REDO-SEARCH-IN-MAP-AREA = REDO SEARCH IN MAP AREA
# Label for a button that removes a vote of agreement
Remove-agreement = Remove agreement
# Traditional project leave: remove all observations from project, showing a count of how many obs will be removed
Remove-all-your-observations-from-this-project-X = Remove all your observations from this project ({ $count })
# Label for a button that removes a vote of disagreement
Remove-disagreement = Remove disagreement
Remove-favorite = Remove favorite
# Label for button that removes an identification
Remove-identification = Remove identification
Remove-Photos = Remove Photos
Remove-project-filter = Remove project filter
Remove-taxon-filter = Remove taxon filter
# Accessibility label for the star button when the current search is already saved
Remove-this-saved-search = Remove this saved search
Remove-user-filter = Remove user filter
# Toast shown after the user un-saves a saved Explore search
Removed-from-Saved-Searches = Removed from Saved Searches
# Label for button that removes an observation's taxon
Removes-this-observations-taxon = Removes this observation's taxon
# Hint for a button that removes a vote of agreement
Removes-your-vote-of-agreement = Removes your vote of agreement
# Hint for a button that removes a vote of disagreement
Removes-your-vote-of-disagreement = Removes your vote of disagreement
# Display name for the iconic taxa category for reptilia
Reptiles = Reptiles
Required = Required
# Quality grade indicating observation is accurate and complete enough to
# share outside of iNat
Research-Grade--quality-grade = Research Grade
RESEARCH-GRADE--quality-grade = RESEARCH GRADE
# Onboarding Research Grade screen: shown above the Continue button. Text in
# <1> tags is bold
Research-Grade-observations-can-more-easily-be-used-to = <0>Research Grade observations can more easily be used to </0><1>make new discoveries</1><0> and </0><1>protect nature.</1>
# Reset password button
RESET-PASSWORD = RESET PASSWORD
# Label for a button that resets a sound recording
RESET-RECORDING = RESET RECORDING
RESET-SEARCH = RESET SEARCH
# Header of a popup confirming that the user wants to reset a sound
# recording
RESET-SOUND-header = RESET SOUND?
# Label for a button that resets the state of an interface, e.g. a button that
# resets the sound recorder to its original state
Reset-verb = Reset
RESTART-APP = RESTART APP
# Label for button that restores a withdrawn identification
Restore = Restore
# Button on the advanced search screen that switches to the simpler search screen
RETURN-TO-STANDARD-SEARCH = RETURN TO STANDARD SEARCH
Reveal = Reveal
REVIEW-INATURALIST = REVIEW INATURALIST
# Title for section of observation filters for controls over whether you have
# reviewed the observations or not
REVIEWED = REVIEWED
Reviewed-observations-only = Reviewed observations only
# Accessibility label for a button in the photo viewer that turns the photo a
# quarter turn counterclockwise
Rotate-photo = Rotate photo
# Label for the satellite map type
Satellite--map-type = Satellite
# Label for a button that persists something
SAVE = SAVE
SAVE-ALL = SAVE ALL
# Button that saves all observations in a batch of multiple observations
Save-all-observations = Save all observations
SAVE-CHANGES = SAVE CHANGES
# Accessibility label for a button that crops the photo to the part inside the frame
Save-crop = Save crop
SAVE-FOR-LATER = SAVE FOR LATER
SAVE-LOCATION = SAVE LOCATION
# Accessibility label for the star button that saves the current search
Save-this-search = Save this search
Saved-Observation = Saved observation, in queue to upload
# Toast shown when the user tries to save a search but has already saved as many
# as we can keep. { $count } is the maximum number of saved searches we keep
Saved-search-not-added-maximum-of-X = Saved search not added, maximum of { $count }
# Heading above the list of searches the user has saved
Saved-searches = Saved searches
# Heading of the saved searches section on the advanced search screen
SAVED-SEARCHES = SAVED SEARCHES
# Tips how to take good photos
scat-tracks-and-eggs-all-count-as-do-fallen-leaves-fruits = scat, tracks, and eggs all count, as do fallen leaves, fruits, and other parts of a plant or animal.
Scientific-Name = Scientific Name
Scientific-Name-Common-Name = Scientific Name (Common Name)
# Title for a search interface
SEARCH = SEARCH
# Title for a search interface
Search = Search
# Label for the button that submits a search on the universal search screen
SEARCH--button = SEARCH
# Placeholder for the location field in universal search
Search-for-a-location = Search for a location
Search-for-a-project = Search for a project
SEARCH-FOR-A-TAXON = SEARCH FOR A TAXON
Search-for-a-taxon = Search for a taxon
# Placeholder for the taxon/user/project field in universal search
Search-for-species-user-or-project = Search for species, user, or project
SEARCH-LOCATION = SEARCH LOCATION
SEARCH-PROJECTS = SEARCH PROJECTS
# Accessibility label for a saved search, combining what is being searched for with where,
# e.g. "Fungi, California"
Search-subject-comma-place = { $subject }, { $place }
Search-suggestions-with-location = Search suggestions with location
Search-suggestions-without-location = Search suggestions without location
SEARCH-TAXA = SEARCH TAXA
SEARCH-USERS = SEARCH USERS
# Accessibility label for navigating to journal posts screen
See-journal-posts = See journal posts
# Accessibility label for Observations button on UserProfile screen
See-observations-by-this-user-in-Explore = See observations by this user in Explore
# Accessibility label for Explore button on TaxonDetails screen
See-observations-of-this-taxon-in-explore = See observations of this taxon in explore
# Accessibility label for navigating to project members screen
See-project-members = See project members
# Accessibility label for Species button on UserProfile screen
See-species-observed-by-this-user-in-Explore = See species observed by this user in Explore
Select-a-date-and-time-for-observation = Select a date and time for observation
Select-a-response = Select a response
Select-a-species = Select a species
Select-captive-or-cultivated-status = Select captive or cultivated status
Select-geoprivacy-status = Select geoprivacy status
Select-or-drag-media = Select or drag media
Select-photo = Select photo
SELECT-THIS-TAXON = SELECT THIS TAXON
# Label for an element that let's you select a user
Select-user = Select user
Selects-iconic-taxon-X = Selects iconic taxon { $iconicTaxon }.
Separate-Photos = Separate Photos
# Month of September
September = September
SETTINGS = SETTINGS
Share = Share
SHARE-DEBUG-LOGS = SHARE DEBUG LOGS
Share-location = Share Location
Share-map = Share map
# Preceded by the fragment # Preceded by the fragment, "By uploading your observation to iNaturalist, you can:"
Share-your-observation-where-it-can-help-scientists = Share your observation, where it can help scientists across the world better understand biodiversity.
# Title of a camera tip about mollusks
Shell-from-several-angles = Shell from several angles
SHOP-INATURALIST-MERCH = SHOP INATURALIST MERCH
Show-observation-options = Show observation options.
# Body of the camera tip "Top and side views" for insects
Show-the-body-shape-and-wing-patterns-For-butterflies-try-to-get-the-underside-of-the-wings-too = Show the body shape and wing patterns. For butterflies, try to get the underside of the wings too.
# Body of the camera tip "Top of the cap" for fungi
Show-the-color-and-texture-of-the-cap-and-its-shape = Show the color and texture of the cap, and its shape.
# Body of the camera tip "Top view" for echinoderms
Show-the-full-shape-and-colors-For-sea-stars-include-every-arm = Show the full shape and colors. For sea stars, include every arm.
# Body of the camera tip "Stem and what it grows on" for fungi
Show-the-very-base-even-if-its-partly-buried-and-whether-its-growing-on-wood-soil-or-leaves = Show the very base, even if it's partly buried, and whether it's growing on wood, soil, or leaves.
# Body of the camera tip "Claws and legs" for crustaceans
Show-their-size-color-and-shape-Similar-crabs-often-differ-here = Show their size, color, and shape. Similar crabs often differ here.
# Message when offline search results are being displayed
Showing-offline-search-results--taxa = Showing offline search results. To search for more species, try again when connected to the Internet.
# Label for button that shows identification suggestions
Shows-identification-suggestions = Shows identification suggestions
# Accessibility hint for button that shows observation creation options
Shows-observation-creation-options = Shows observation creation options
# Accessibility label for a button that allows user to sign in with their Apple account
Sign-in-with-Apple = Sign in with Apple
# Title of an error alert when Sign in with Apple fails
Sign-in-with-Apple-Failed = Sign in with Apple Failed
# Accessibility label for button that allows user to sign in with their Google account
Sign-in-with-Google = Sign in with Google
Sign-in-with-Google-Failed = Sign in with Google Failed
# Body of the camera tip "Whole body from the side" for mammals
Size-shape-and-tail-length-can-tell-identifiers-a-lot-especially-for-larger-mammals = Size, shape, and tail length can tell identifiers a lot, especially for larger mammals.
Skip-for-now = Skip for now
# Generic error message
Something-went-wrong = Something went wrong.
Sorry-this-observation-was-deleted = Sorry, this observation was deleted
# Error message if the app tries to open a URL the operating system can't
# handle
Sorry-we-dont-know-how-to-open-that-URL = Sorry, we don't know how to open that URL: { $url }
SORT-BY = SORT BY
Sort-by = Sort by
# Accessibility label for a button that allows users to sort observations
# Label for observations sort menu
SORT-OBSERVATIONS = SORT OBSERVATIONS
# Label for species sort menu
SORT-SPECIES = SORT SPECIES
# Header for a project rule requiring an observation to have a sound
Sound--project-rule = Sound
# Character separating current position and total duration when playing a
# sound, e.g. 00:12 / 03:00 uses "/" as the separator. This can be anything,
# but it should be very short.
sound-playback-separator = /
Sound-recorder = Sound recorder
sound-recorder-help-A-recording-of = A recording of 5-15 seconds is best to help identifiers.
sound-recorder-help-Get-as-close-as-you-can = Get as close as you safely can to record the organism.
sound-recorder-help-Get-closer = Get closer
sound-recorder-help-Keep-it-short = Keep it short
sound-recorder-help-Make-sure = Make sure the sound of your own movement doesn’t cover up the sound of the organism.
sound-recorder-help-One-organism = One organism
sound-recorder-help-Stop-moving = Stop moving
sound-recorder-help-Try-to-isolate = Try to isolate the sound of a single organism. If you can’t, make sure to leave a note of which organism you’re recording.
Sounds = Sounds
Source-List = <0>(Source List: </0><1>{ $source }</1><0>)</0>
Species = Species
# Description of the Date Observed: Oldest species sort order
Species-first-observed-least-recently-appear-first = Species first observed least recently appear first
# Description of the Date Observed: Newest species sort order
Species-first-observed-recently-appear-first = Species first observed recently appear first
Species-I-havent-observed = Species I haven't observed
Species-with-the-least-observations-appear-first = Species with the least observations appear first
Species-with-the-most-observations-appear-first = Species with the most observations appear first
SPECIES-WITHOUT-NUMBER =
    { $count ->
        [one] SPECIES
       *[other] SPECIES
    }
# Header for a project rule requiring an observation to be identified as one
# of the taxa listed below it
Specific-identification--project-rule = Specific identification
# Header for a project rule requiring an observation to be in a place chosen
# by the project
Specific-location--project-rule = Specific location
# Title of a camera tip about echinoderms
Spines-and-texture = Spines and texture
# Body of the camera tip "Colors and patterns" for fishes
Spots-stripes-and-bars-are-often-what-tells-similar-species-apart = Spots, stripes, and bars are often what tells similar species apart.
# Common name of the beetle species Diabrotica undecimpunctata, shown in the
# sample activity feed on the onboarding community identification screen
Spotted-Cucumber-Beetle = Spotted Cucumber Beetle
# Label for the standard map type
Standard--map-type = Standard
Start-must-be-before-end = The start date must be before the end date.
Start-upload = Start upload
# Accessibility hint for button that starts recording a sound
Starts-recording-sound = Starts recording sound
Stay-on-this-screen = Stay on this screen while your location loads.
# Title of a camera tip about reptiles
Stay-safe = Stay safe
# Title of a camera tip about fungi
Stem-and-what-it-grows-on = Stem and what it grows on
# Body of the camera tip "Whole plant" for plants
Step-back-and-get-the-whole-plant-plus-a-bit-of-whats-around-it = Step back and get the whole plant, plus a bit of what's around it.
Still-loading = Still loading...
Still-need-help = Still need help? You can file a support request here.
# Button or accessibility label for an interactive element that stops an upload
Stop-upload = Stop upload
# Imperative verb for stopping the recording of a sound
Stop-verb = Stop
# Accessibility hint for a button that stops the recording of a sound
Stops-recording-sound = Stops recording sound
SUBMIT = SUBMIT
SUGGEST-ID = SUGGEST ID
# Identification category
supporting--identification = Supporting
Switches-to-tab = Switches to { $tab } tab.
Sync-observations = Sync observations
Syncing = Syncing...
# Help text for the button that opens the multi-capture camera
Take-photo = Take photo
Take-photos = Take photos
Tap-here-to-switch-to-Advanced-Mode = Tap here to switch to Advanced Mode
# Shown in place of a group of observations that failed to load, prompting the user to
# request them again
Tap-to-try-loading-again = Tap to try loading again
# label in project requirements
Taxa = Taxa
TAXON = TAXON
# Settings screen
TAXON-NAMES-DISPLAY = TAXON NAMES DISPLAY
TAXONOMIC-RANKS = TAXONOMIC RANKS
# Header for a block of text describing a taxon's taxonomy
TAXONOMY-header = TAXONOMY
TEAM = TEAM
Terms-of-Use = Terms of Use
TERMS-OF-USE = TERMS OF USE
Thank-you-for-sharing-your-feedback = Thank you for sharing your feedback to help us improve!
Thanks-for-using-any-suggestions = Thanks for using this app! Do you have any suggestions for the people who make it?
That-email-is-already-associated-with-an-account = That email is already associated with an account.
That-user-profile-doesnt-exist = That user profile doesn't exist
That-username-is-unavailable = That username is unavailable
# Title on the match screen, when there is no top suggestion but other suggestions with low confidence
The-AI-is-not-confident-It-may-be-one-of-the-IDs-below = The AI is not confident. It may be one of the IDs below.
# Text on Match screen when there are no suggestions found at all for a user photo
The-AI-is-not-confident-Upload-to-ask-the-community = The AI is not confident. Upload to ask the community.
# Explanation on observation details for an observation with Research Grade quality grade
The-community-agrees-on-an-identification = The community agrees on an identification, and this observation can now more easily be used to make new discoveries and protect nature.
# Onboarding Research Grade screen: checklist item completing "Your
# observation can become Research Grade when:". Text in <1> tags is bold
the-community-vets-the-identification = <0>the community </0><1>vets the identification</1>
The-exact-location-will-be-hidden = The exact location will be hidden publicly, and instead generalized to a larger area. (Threatened and endangered species are automatically obscured).
# Onboarding Impact screen: body of a story about a moth rediscovered in New
# Zealand. The Frosted Phoenix is the moth's common name (taxon ID: 398171)
The-Frosted-Phoenix-hadnt-been-spotted-in-decades = The Frosted Phoenix hadn't been spotted in decades and was once thought extinct... until a tourist shared a photo on iNaturalist without realizing what it was.
# Description for modal that pops up when user first logs in and goes to notifications screen
The-iNaturalist-community-will-help-verify-and-refine-identifications = The iNaturalist community will help verify and refine identifications on your observations to create Research Grade data for science and conservation.
The-iNaturalist-Network = The iNaturalist network is a collection of localized websites that are fully connected to the global iNaturalist community. Network sites are supported by local institutions that promote local use and facilitate the use of data from iNaturalist to benefit local biodiversity.
# Describes what happens when geoprivacy is set to private
The-location-will-not-be-visible-to-others = The location will not be visible to others, which might make the observation impossible to identify.
The-models-that-suggest-species = The models that suggest species based on visual similarity and location are thanks in part to collaborations with Sara Beery, Tom Brooks, Elijah Cole, Christian Lange, Oisin Mac Aodha, Pietro Perona, and Grant Van Horn.
# Body of the camera tip "Tracks and scat" for mammals
These-count-too-Put-something-near-them-for-scale-like-a-coin-or-your-shoe = These count, too! Put something near them for scale, like a coin or your shoe.
This-comment-was-hidden-for-violating-community-guidelines-or-terms = This comment was hidden for violating Community Guidelines or Terms of Use.
This-identification-was-hidden-for-violating-community-guidelines-or-terms = This identification was hidden for violating Community Guidelines or Terms of Use.
This-image-was-hidden-for-violating-community-guidelines-or-terms = This photo was hidden for violating Community Guidelines or Terms of Use.
#  Wild status sheet descriptions
This-is-a-wild-organism = This is a wild organism and wasn't placed in this location by humans.
This-is-how-taxon-names-will-be-displayed = This is how all taxon names will be displayed to you across iNaturalist:
# Text shown only for new users on their own ID on their first few observations
This-is-your-identification-other-people-may-help-confirm-it = This is your identification. Other people may help confirm it!
# Body of the camera tip "Head from top and side" for reptiles
This-matters-most-for-snakes-since-the-scales-on-the-head-are-often-what-identifiers-use-to-name = This matters most for snakes, since the scales on the head are often what identifiers use to name the species.
This-may-take-a-few-seconds = This may take a few seconds.
This-observation-has-no-comments-or-identifications-yet = This observation has no comments or identifications yet.
This-observation-has-not-met-the-conditions-required-to-meet-Research-Grade = This observation has not met the conditions required to meet Research Grade status
# Title on observation details for an observation with casual quality grade
This-observation-is-casual = This observation is casual.
# Title on observation details for an observation with Research Grade quality grade
This-observation-is-Research-Grade = This observation is Research Grade
# Subtitles on Add to Projects membership rule rows
This-observation-must-be-in-a-specific-location = This observation must be in a specific location specified by the project. Please check the project page for details.
This-observation-must-be-marked-captive-cultivated = This observation must be marked captive/cultivated.
This-observation-must-be-marked-wild = This observation must be marked wild.
This-observation-must-be-marked-wild-have-photo = This observation must be marked wild, have photo or sound evidence, have a date, and have a location.
This-observation-must-have-a-location = This observation must have a location.
This-observation-must-have-an-identification = This observation must have an identification.
This-observation-must-have-an-identification-in-the-following-taxon = This observation must have an identification in the following taxon:
This-observation-must-have-photo-evidence = This observation must have photo evidence.
This-observation-must-have-photo-or-sound-evidence = This observation must have photo or sound evidence.
This-observation-must-have-sound-evidence = This observation must have sound evidence.
This-observation-needs-more-identifications = This observation needs more identifications to reach Research Grade status
# Title on observation details for an observation with needs ID quality grade
This-observation-needs-more-identifications--status-title = This observation needs more identifications
This-observer-has-opted-out-of-the-Community-Taxon = This observer has opted out of the Community Taxon
This-organism-was-placed-by-humans = This organism was placed in this location by humans. This applies to things like garden plants, pets, and zoo animals.
This-sound-was-hidden-for-violating-community-guidelines-or-terms = This sound was hidden for violating Community Guidelines or Terms of Use.
This-user-has-no-followers = This user has no followers.
This-user-has-not-joined-any-projects = This user has not joined any projects.
This-user-is-not-following-anyone = This user is not following anyone.
To-add-to-this-project-all-required-fields-must-be-filled = To add to this project, all required fields must be filled
To-sync-your-observations-to-iNaturalist = To sync your observations to iNaturalist, please log in.
To-view-nearby-organisms-please-enable-location = To view nearby organisms, please enable location.
To-view-nearby-projects-please-enable-location = To view nearby projects, please enable location.
To-view-this-observations-Collection-and-Umbrella-Projects = To view this observation’s Collection and Umbrella Projects, go to its observation page once it’s uploaded.
# Onboarding Research Grade screen: headline. Text in <1> tags is underlined
Together-we-help-observations-reach-Research-Grade = <0>Together, we help observations reach </0><1>Research Grade</1><0>.</0>
Toggle-map-type = Toggle map type
# Accessibility hint for tapping a collapsible section header
Toggles-the-section-open-or-closed = Toggles the section open or closed.
# Title of a camera tip about insects
Top-and-side-views = Top and side views
TOP-ID-SUGGESTION = TOP ID SUGGESTION
# Title of a camera tip about fungi
Top-of-the-cap = Top of the cap
# Title of a camera tip about arachnids
Top-view--arachnids = Top view
# Title of a camera tip about crustaceans
Top-view--crustaceans = Top view
# Title of a camera tip about echinoderms
Top-view--echinoderms = Top view
# Title of a camera tip about mammals
Tracks-and-scat = Tracks and scat
Traditional-Project = Traditional Project
Traditional-Projects = Traditional Projects
# Body of the camera tip "Head, beak, and body" for birds
Try-to-get-the-head-beak-and-body-in-focus-Their-shapes-say-a-lot-about-what-kind-of-bird-it-is = Try to get the head, beak, and body in focus. Their shapes say a lot about what kind of bird it is.
Umbrella-Project = Umbrella Project
# Title of a camera tip about fungi
Underside = Underside
UNFOLLOW = UNFOLLOW
UNFOLLOW-USER = UNFOLLOW USER?
# Country name, shown as the location of a story on the onboarding Impact screen
United-Kingdom = United Kingdom
# Country name, shown as the location of a story on the onboarding Impact screen
United-States = United States
# Text to show when a taoxn rank is unknown or missing
Unknown--rank = Unknown
# Text to show when a taxon or identification is unknown or missing
Unknown--taxon = Unknown
# Text to show when a user (or their name) is unknown or missing
Unknown--user = Unknown
# Generic error message
Unknown-error = Unknown error
Unknown-organism = Unknown organism
# Header title for the Explore context showing species the user has not observed
Unobserved = Unobserved
Unreviewed-observations-only = Unreviewed observations only
Upload-Complete = Upload Complete
Upload-in-progress = Upload in progress
UPLOAD-NOW = UPLOAD NOW
Upload-photos = Upload photos
Upload-Progress = Upload { $uploadProgress } percent complete
UPLOAD-TO-INATURALIST = UPLOAD TO INATURALIST
# Shows the number of observations a user can upload to iNat from my observations page
Upload-x-observations =
    Upload { $count ->
        [one] 1 observation
       *[other] { $count } observations
    }
Upload-your-observations-to-contribute-data-to-help-save-species = Upload your observations to contribute data to help save species.
# Describes whether a user made this observation from web, iOS, or Android
Uploaded-via-application = Uploaded via: { $application }
# Shows the progress of uploads for X of Y observations, but omits the
# word "observations" so the message won't get cut off on small screens
Uploading-x-of-y = Uploading { $currentUploadCount } of { $total }
# Shows the number of observations a user is currently uploading out of total on my observations page
Uploading-x-of-y-observations =
    { $total ->
        [one] Uploading { $currentUploadCount } observation
       *[other] Uploading { $currentUploadCount } of { $total } observations
    }
Use-iNaturalist-to-identify-any-living-thing = Use iNaturalist to identify any living thing
# Text for a button prompting the user to grant access to location
USE-LOCATION = USE LOCATION
Use-the-devices-other-camera = Use the device's other camera.
Use-the-iNaturalist-camera-to-see-real-time-identifications-and-take-photos = Use the iNaturalist camera to see real-time identifications and take photos!
Use-your-devices-microphone-to-record-animal-sounds-and-share-them = Use your device’s microphone to record animal sounds and share them to get identifications and contribute to science!
USER = USER
User = User { $userHandle }
# Onboarding community identification screen: header of a sample activity feed
# entry where another person commented on the user's observation. userName is
# a username. Text in <1> tags is bold
user-added-a-comment = <1>{ $userName }</1><0> added a comment</0>
# Onboarding community identification screen: header of a sample activity feed
# entry where another person identified the user's observation. userName is a
# username. Text in <1> tags is bold
user-identified-your-observation = <1>{ $userName }</1><0> identified your observation!</0>
# Appears above the text fields
USERNAME-OR-EMAIL = USERNAME OR EMAIL
# label in project requirements
Users = Users
Using-location = Using location
# Header for a project rule requiring an observation to be eligible for
# Research Grade
Verifiable--project-rule = Verifiable
# Onboarding carousel slide 3 description
Verified-IDs-are-used-for-science-and-conservation = Verified IDs are used for science and conservation
# Listing of app and build versions
Version-app-build = Version { $appVersion } ({ $buildVersion })
VIEW-ALL-X-PLACES = VIEW ALL { $count } PLACES
VIEW-ALL-X-PROJECTS = VIEW ALL { $count } PROJECTS
VIEW-ALL-X-TAXA = VIEW ALL { $count } TAXA
VIEW-ALL-X-USERS = VIEW ALL { $count } USERS
VIEW-CHILDREN-TAXA = VIEW CHILDREN TAXA
VIEW-DATA-QUALITY-ASSESSMENT = VIEW DATA QUALITY ASSESSMENT
VIEW-EDUCATORS-GUIDE = VIEW EDUCATOR'S GUIDE
# Button on user profile that displays a list of users that follow that user
VIEW-FOLLOWERS = VIEW FOLLOWERS
# Button on user profile that displays a list of users that the user is following
VIEW-FOLLOWING = VIEW FOLLOWING
View-in-browser = View in browser
VIEW-IN-EXPLORE = VIEW IN EXPLORE
VIEW-INATURALIST-HELP = VIEW INATURALIST HELP
# Button or accessibility label for an element that lets the user view a
# photo
View-photo = View photo
View-photo-licensing-info = View photo licensing info
VIEW-PROJECT-REQUIREMENTS = VIEW PROJECT REQUIREMENTS
# Button that lets user view a list of projects related to the observation or user profile they're viewing
VIEW-PROJECTS = VIEW PROJECTS
# Label for a button that shows identification suggestions for an observation
# or photo
View-suggestions = View suggestions
Watch-your-notifications-for-identifications = Watch your notifications for identifications!
We-are-not-confident-enough-to-make-a-top-ID-suggestion = We’re not confident enough to make a top ID suggestion, but here are some other suggestions:
# Onboarding location permission screen: reassurance about how location is used
We-dont-sell-your-data = We don’t sell your data
# Onboarding location permission screen: reassurance about how location is used
We-only-use-this-for-observations-you-upload-to-iNaturalist = We only use this for observations you upload to iNaturalist
# Title of a camera tip about arachnids
Web-burrow-or-surroundings = Web, burrow, or surroundings
Welcome-back = Welcome back!
# Onboarding observation story screen: label for the row showing what was seen
# in the sample observation
What = What
WHAT-IS-INATURALIST = WHAT IS INATURALIST?
# Heading in the camera tips sheet above the tips for each group of organisms
What-to-take-a-picture-of = What to take a picture of
Whats-more-by-recording = What's more, by recording and sharing your observations, you'll create research-quality data for scientists working to better understand and protect nature. So if you like recording your findings from the outdoors, or if you just like learning about life, join us!
# Onboarding observation story screen: label for the row showing when the
# sample observation was made
When = When
When-tapping-the-green-observation-button = When tapping the green observation button, open:
# Onboarding observation story screen: label for the row showing where the
# sample observation was made
Where = Where
# Onboarding welcome screen: tagline below the iNaturalist logo
Where-your-curiosity-contributes-to-science = Where your curiosity contributes to science.
# Onboarding observation story screen: label for the row showing who made the
# sample observation
Who = Who
# Title of a camera tip about fishes
Whole-body-from-the-side--fishes = Whole body from the side
# Title of a camera tip about mammals
Whole-body-from-the-side--mammals = Whole body from the side
# Title of a camera tip about plants
Whole-plant = Whole plant
WIKIPEDIA = WIKIPEDIA
Wild = Wild
# Tips how to take good photos
Wild-animals-and-plants = Wild animals and plants
WILD-STATUS = WILD STATUS
# Label for a button that withdraws an identification
Withdraw = Withdraw
# Button to Withdraw identification made by user
WITHDRAW-ID = WITHDRAW ID
WITHDRAW-ID-QUESTION = WITHDRAW ID?
Withdraws-identification = Withdraws identification
Worldwide = Worldwide
WORLDWIDE = WORLDWIDE
Would-you-like-to-discard-your-current-recording-and-start-over = Would you like to discard your current recording and start over?
# Header of the sheet shown when closing an onboarding education step
Would-you-like-to-exit-the-demo = Would you like to exit the demo?
Would-you-like-to-suggest-the-following-identification = Would you like to suggest the following identification?
x-comments =
    { $count ->
        [one] { $count } comment
       *[other] { $count } comments
    }
# Number of observations with an upload failure in ObsEdit multiple observation screen
x-failed =
    { $count ->
        [one] { $count } failed
       *[other] { $count } failed
    }
# Number of filters applied to a saved search
X-filters =
    { $count ->
        [one] { $count } filter
       *[other] { $count } filters
    }
# Subtitle for a screen showing the list of followers a user has
X-FOLLOWERS =
    { $count ->
        [one] { $count } FOLLOWER
       *[other] { $count } FOLLOWERS
    }
X-Identifications =
    { $count ->
        [one] { $count } Identification
       *[other] { $count } Identifications
    }
x-identifications =
    { $count ->
        [one] { $count } identification
       *[other] { $count } identifications
    }
# Label for a count of identifiers that appears above this text
X-IDENTIFIERS--below-number =
    { $count ->
        [one] IDENTIFIER
       *[other] IDENTIFIERS
    }
# Subtitle for a screen showing a list of journal posts
X-JOURNAL_POSTS =
    { $count ->
        [one] { $count } JOURNAL POST
       *[other] { $count } JOURNAL POSTS
    }
# Subheader for number of project members screen
X-MEMBERS =
    { $count ->
        [one] { $count } MEMBER
       *[other] { $count } MEMBERS
    }
# Shows number of observations in a variety of contexts
X-Observations =
    { $count ->
        [one] 1 Observation
       *[other] { $count } Observations
    }
# Label for a count of observations that appears above this text
X-OBSERVATIONS--below-number =
    { $count ->
        [one] OBSERVATION
       *[other] OBSERVATIONS
    }
X-observations-deleted =
    { $count ->
        [one] 1 observation deleted
       *[other] { $count } observations deleted
    }
X-observations-uploaded =
    { $count ->
        [one] 1 observation uploaded
       *[other] { $count } observations uploaded
    }
# Label for a count of observers that appears above this text
X-OBSERVERS--below-number =
    { $count ->
        [one] OBSERVER
       *[other] OBSERVERS
    }
# Progress or position indicator, e.g. when viewing 2 of 3 observations, or 3
# of 10 photos
X-of-Y =
    { $x ->
        [one] 1
       *[other] { $x }
    } { $y ->
        [one] of { $y }
       *[other] of { $y }
    }
X-percent = { $count }%
X-percent-confidence = { $count }% confidence
# Displays number of photos attached to an observation in the Media Viewer
X-PHOTOS =
    { $photoCount ->
        [one] 1 PHOTO
       *[other] { $photoCount } PHOTOS
    }
# Displays number of photos and observations a user has selected from the camera roll
X-PHOTOS-X-OBSERVATIONS =
    { $photoCount ->
        [one] 1 PHOTO
       *[other] { $photoCount } PHOTOS
    }, { $observationCount ->
        [one] 1 OBSERVATION
       *[other] { $observationCount } OBSERVATIONS
    }
# Displays number of photos and sounds attached to an observation in the Media
# Viewer
X-PHOTOS-Y-SOUNDS =
    { $photoCount ->
        [one] 1 PHOTO
       *[other] { $photoCount } PHOTOS
    }, { $soundCount ->
        [one] 1 SOUND
       *[other] { $soundCount } SOUNDS
    }
X-PROJECTS = { $projectCount } PROJECTS
# Number of observations saved in ObsEdit multiple observation screen
x-saved =
    { $count ->
        [one] { $count } saved
       *[other] { $count } saved
    }
# Displays number of sounds attached to an observation in the Media Viewer
X-SOUNDS =
    { $count ->
        [one] 1 SOUND
       *[other] { $count } SOUNDS
    }
# Label for a count of observations that appears above this text
X-SPECIES--below-number =
    { $count ->
        [one] SPECIES
       *[other] SPECIES
    }
# Number of observations uploaded in ObsEdit multiple observation screen
x-uploaded =
    { $count ->
        [one] { $count } uploaded
       *[other] { $count } uploaded
    }
# Number of observations with upload in progress in ObsEdit multiple observation screen
x-uploading =
    { $count ->
        [one] { $count } uploading
       *[other] { $count } uploading
    }
x-uploads-failed =
    { $count ->
        [one] { $count } upload failed
       *[other] { $count } uploads failed
    }
Yes-but-only-if-I-add-the-observation-to-the-project-myself = Yes, but only if I add the observation to the project myself
# Button confirming the user wants to leave the onboarding demo
YES-EXIT = YES, EXIT
Yes-no-matter-who-adds-the-observation-to-the-project = Yes, no matter who adds the observation to the project
# Onboarding Research Grade screen: shown in place of a username on a sample
# observation, to show it as the user's own
you--observer = you
You-are-offline = You are offline
You-are-offline-Tap-to-reload = You are offline. Tap to reload.
You-are-offline-Tap-to-try-again = You are offline. Tap to try again.
You-can-add-up-to-20-media = You can add up to 20 photos and 20 sounds per observation.
# Onboarding location permission screen: reassurance about how location is used
You-can-adjust-your-location-privacy-on-every-observation = You can adjust your location privacy on every observation
You-can-also-check-out-merchandise = You can also check out merchandise for iNaturalist and Seek at our store below!
# One-time tip in the AI camera, in a speech bubble pointing at the button
# that opens the photo library to upload existing photos
YOU-CAN-ALSO-UPLOAD-PHOTOS = YOU CAN ALSO UPLOAD PHOTOS
# Body of the sheet shown when closing an onboarding education step; the demo can be replayed from Settings
You-can-always-revisit-this-later-in-settings = You can always revisit this later in settings.
You-can-click-join-on-the-project-page = You can click “join” on the project page.
You-can-find-answers-on-our-help-page = You can find answers on our help page.
You-can-manually-add-observations-to-Traditional-Projects-you-have-joined = You can manually add observations to Traditional Projects you have joined.
You-can-now-upload-your-observations-to-iNaturalist-and-contribute = You can now upload your observations to iNaturalist and contribute to global biodiversity research.
You-can-only-add-20-photos-per-observation = You can only add 20 photos per observation
# Body of the sheet shown when closing an onboarding sign-up step
You-can-only-get-identifications-from-other-people-by-creating-an-account = You can only get identifications from other people by creating an account.
# Text below the heading of the onboarding sign-up email step, explaining why to create an account
You-can-post-observations-and-other-naturalists-can-respond-to-what-you-find = You can post observations, and other naturalists can respond to what you find!
You-can-still-share-the-file = You can still share the file with another app. If you can email it, please send it to { $email }
# Onboarding community identification screen: a note left with a sample
# identification of a spotted beetle, explaining how the identifier knew what
# it was
You-can-tell-because-of-the-spots = You can tell because of the spots!
You-can-upload-this-observation-to-our-community = You can upload this observation to our community to get an identification from a real person, and help our AI improve its identifications in the future
You-cant-add-or-remove-observations-from-collection-and-umbrella-projects = You can’t add or remove observations from collection and umbrella projects.
You-changed-filters-will-be-discarded = You changed filters, but they were not applied to your explore search results.
# Onboarding community identification screen: first entry in a sample activity
# feed about the user's own observation. Text in <1> tags is bold
you-created-an-observation-with-an-identification = <1>you</1><0> created an observation with an identification</0>
You-have-no-notifications-get-started-by-creating-your-own-observations = You have no notifications! Get started by creating your own observations.
You-have-no-notifications-you-will-see-updates-to-obs-you-have-left-IDs-or-comments-on = You have no notifications! You will see updates to observations you have left IDs or comments on here.
You-have-opted-out-of-the-Community-Taxon = You have opted out of the Community Taxon
You-havent-joined-any-projects-yet = You haven’t joined any projects yet!
You-havent-joined-any-Traditional-Projects-yet = You haven’t joined any Traditional Projects yet!
You-havent-observed-any-species-yet = You haven't observed any species yet.
You-likely-observed-a-species-in-this-group = You likely observed a species in this group
You-likely-observed-this-species = You likely observed this species
You-may-have-observed-a-species-in-this-group = You may have observed a species in this group
You-may-have-observed-this-species = You may have observed this species
# Description for modal that pops up if user logs in and has more than 50 observations
You-may-notice-changes-to-how-things-look-and-flow = You may notice changes to how things look and flow. You can control your options in the settings.
You-must-install-Google-Play-Services-to-sign-in-with-Google = You must install Google Play Services to sign in with Google.
# Error message when you try to do something that requires an Internet
# connection but such a connection is, tragically, missing
You-need-an-Internet-connection-to-do-that = You need an Internet connection to do that.
# Error message when you try to do something that requires log in
You-need-log-in-to-do-that = You need to log in to do that.
You-need-to-be-logged-in-to-add-observations-to-projects = You need to be logged in to add observations to projects.
You-observed-a-species-in-this-group = You observed a species in this group
You-observed-this-species = You observed this species
You-will-see-notifications = You’ll see notifications here once you log in & upload observations.
Your-donation-to-iNaturalist = Your donation to iNaturalist supports the improvement and stability of the mobile apps and website that connects millions of people to nature and enables the protection of biodiversity worldwide!
Your-email-is-confirmed = Your email is confirmed! Please log in to continue.
Your-location-uncertainty-is-over-x-km = Your location uncertainty is over { $x } km, which is too high to be helpful to identifiers. Edit the location and zoom in until the accuracy circle turns green and is centered on where you observed the organism.
# Onboarding Research Grade screen: introduces a checklist of the
# requirements for an observation to become Research Grade
Your-observation-can-become-Research-Grade-when = Your observation can become Research Grade when:
# Title for modal shown to users after they make five observations
Your-observations-can-help-science = Your observations can help science!
# Onboarding Impact screen: headline. Text in <1> tags is underlined
Your-observations-make-a-difference = <0>Your observations make a </0><1>difference</1><0>.</0>
Your-observations-will-stay-in-the-project = Your observations will stay in the project and curators will still be able to view their hidden coordinates.
# Subtitle on Add to Projects membership rule row (coordinates_shareable_by_project_curators?)
Your-project-membership-settings-must-allow = Your project membership settings must allow project curators to access the true locations of your project observations. You change location permissions on the project's page.
# Title for modal shown after account creation
Youre-ready-to-share-your-observations = You’re ready to share your observations!
# Text prompting the user to open Settings to grant permission after
# permission has been denied
Youve-denied-permission-prompt = You’ve denied permission. Please grant permission in the settings app.
Youve-previously-denied-camera-permissions = You've previously denied camera permissions, so please enable them in settings.
Youve-previously-denied-location-permissions = You’ve previously denied location permissions, so please enable them in settings.
Youve-previously-denied-microphone-permissions = You’ve previously denied microphone permissions, so please enable them in settings.
# Body of the camera tip "Keep it sharp" for birds
Zoom-in-as-far-as-you-can-without-the-photo-getting-blurry-A-clear-photo-from-farther-away-is-more = Zoom in as far as you can without the photo getting blurry. A clear photo from farther away is more useful.
Zoom-in-as-much-as-possible-to-improve = Zoom in as much as possible to improve location accuracy and get better identifications.
Zoom-to-current-location = Zoom to current location
# Label for button that shows zoom level, e.g. on a camera
zoom-x = { $zoom }×
