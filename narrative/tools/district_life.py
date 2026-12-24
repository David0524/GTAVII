#!/usr/bin/env python3
"""Who is on the street in the six new districts, at five hours, on a weekday and at the weekend (oversight, 24 Dec).
Writes content/district_life.json for sim and crowd; --check compares. Every person is an adult of 25 or more.
HOW FAR TO TRUST IT: the sources below carry single facts (marked `source` on the row that uses them). None gives a head
count or an hour-by-hour picture for the 1970s. All the counts, and most hours, are the lead writer's estimate."""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
HOURS = ["07:00", "12:00", "18:00", "22:00", "02:00"]
SOURCES = {
 "sunday_law": ("https://www.jta.org/archive/n-y-state-court-strikes-down-sunday-closing-law", "June 1976: the court ends the state law that kept retail stores closed on Sunday. In 1974 the big stores are therefore shut on Sundays."),
 "lunch_34th": ("https://forgotten-ny.com/2018/09/1971-new-york/", "Photograph, 1971: a lunchtime crowd at the southwest corner of Fifth Avenue and West 34th Street; clothes of 1970-71 on Seventh Avenue. Also: in the early 70s most West 42nd Street houses showed ordinary pictures, many as grindhouses."),
 "racks_1973": ("https://www.docsteach.org/documents/document/a-frequent-sight-in-midtown-manhattans-famous-garment-district-between-broadway-and-eighth-avenue", "National Archives (DOCUMERICA), April 1973: 'a frequent sight' of the garment district between Broadway and Eighth."),
 "jaywalk_1973": ("https://artsandculture.google.com/asset/dan-mccoy-new-york-new-york-april-1973/oQHC8mTevW12CA", "National Archives (DOCUMERICA), April 1973: midtown traffic jam, people crossing between the cars."),
 "garment_noon": ("https://old.skyscraper.org/EXHIBITIONS/URBAN_FABRIC/case04.php", "Skyscraper Museum: at noon thousands of workers came down onto the street. The photographs are of 1938, so the habit is older than our summer; pushed racks and carts."),
 "garment_trade": ("https://www.gothamcenter.org/garment-industry-history-project", "Trucks blocked the side streets and pushed racks made walking hard. General to the trade, not dated to 1974."),
 "booth_1973": ("https://en.wikipedia.org/wiki/TKTS", "The half-price ticket booth on the square opened in 1973."),
 "terminal": ("https://en.wikipedia.org/wiki/Port_Authority_Bus_Terminal", "About 69 million travelers a year by 1966; the building was near capacity before its enlargement (begun 1975)."),
 "bryant": ("https://bryantpark.org/blog/history-of-bryant-park-modern-times", "By the early 1970s dealers had largely taken the park and midtown workers mostly avoided it; few visitors at night."),
 "madison_park": ("https://www.gothamcenter.org/blog/the-corporate-campaign-to-save-madison-square-park", "Late 1970s: run down after budget cuts; people drinking and sleeping on the benches, dealing by day. Later than 1974, so used lightly."),
 "hotels": ("https://shnny.org/learn-more/what-is-supportive-housing/history-of-supportive-housing/", "Midtown's single-room hotels: poor and older residents; a Times Square hotel leased for older people in 1975."),
 "cleaners": ("https://reuther.wayne.edu/node/2858", "Local 32J of the building service union was made up largely of women."),
 "fare": ("https://www.6sqft.com/all-the-mta-fare-hikes-over-the-last-100-years-plus-a-video-of-when-it-cost-just-15-cents/", "The fare was 35 cents from January 1972 to 1975."),
 "heat": ("https://www.weather.gov/media/okx/Climate/CentralPark/monthlyannualtemp.pdf", "Central Park, mean temperature: July 1974 77.2 F, August 1974 76.4 F."),
}
# (key, archetype, job, share of women, ages, clothes, carrying, weekday[5], saturday[5], sunday as a share of saturday, rain factor, doing[5] or one text, source)
K = lambda *a: a
OFF = "Office clothes: short sleeves and a wide tie, jacket over the arm; print dresses, low heels"
D = {
 "herald_penn": {"name": "Herald Square and Penn Station", "areas": ["Herald Square", "Penn Station"], "people": [
  K("rail_commuter", "evening_commuter", "Commuter off or for the trains", .35, (25, 64), OFF, "Briefcase or handbag, folded paper", (34, 6, 38, 5, 0), (3, 2, 4, 3, 0), .7, .9, ["Up the station stairs and away, fast, nobody looking up", "Early train home, no hurry", "Down to the trains, half running", "Late train, tired walk", ""], None),
  K("store_staff", "bank_teller", "Store clerk or window dresser", .7, (25, 62), "Dark dress or shirt and tie, name badge", "Handbag, lunch in a paper bag", (5, 5, 8, 0, 0), (3, 5, 7, 0, 0), 0, .9, ["Waiting at the staff door", "Lunch standing up, in the shade", "Out of the staff door, shoes changed", "", ""], "sunday_law"),
  K("shopper", "shopper", "Shopper", .7, (25, 75), "Summer dresses, slacks, sun hats, sport shirts", "Shopping bags, one with a store's name", (0, 26, 12, 1, 0), (1, 38, 14, 1, 0), .15, .6, ["Early for the doors", "Window to window, in and out of the stores", "Last purchases, looking for a cab", "Looking in dark windows", ""], "lunch_34th"),
  K("office_lunch", "office_lunch_crowd", "Office worker", .5, (25, 64), OFF, "Paper lunch bag, cold soda", (0, 20, 0, 0, 0), (0, 1, 0, 0, 0), 0, .5, ["", "A quick walk, a frank at a cart", "", "", ""], "lunch_34th"),
  K("traveler", "bus_terminal_crowd", "Traveler with luggage", .45, (25, 78), "Traveling clothes, too warm for the day", "Suitcase, coat, a map", (3, 6, 6, 3, 1), (3, 8, 6, 3, 1), 1, .8, ["Looking for a cab", "Between train and hotel", "Between train and hotel", "Asking the way", "Sitting on a suitcase"], None),
  K("convention", "cab_fare_businessman", "Convention visitor", .2, (28, 66), "Light suit, name tag", "Folder, cigar", (1, 3, 6, 5, 1), (0, 1, 2, 2, 1), .5, .7, ["Breakfast hunt", "Between the hotel and lunch", "Waiting for the others at the hotel door", "Back from dinner in a group", "Last one in"], None),
  K("redcap", "penn_porter", "Redcap", .1, (28, 66), "Red cap, porter's jacket", "Luggage cart", (2, 2, 3, 2, 0), (2, 2, 2, 2, 0), 1, 1, "At the ramp, loading cabs", None),
  K("cart", "cart_vendor", "Cart vendor", .15, (28, 72), "Apron, paper cap, money belt", "The cart", (1, 4, 3, 1, 0), (0, 4, 3, 1, 0), .5, .6, ["Pushing the cart in", "Selling", "Selling", "Packing up", ""], None),
  K("cop", "beat_cop", "Patrolman", .05, (25, 58), "Summer uniform, short sleeves", "Nightstick, memo book", (1, 1, 2, 1, 1), (1, 1, 1, 1, 1), 1, 1, "On the corner; at the ramp when it jams", None),
  K("station_regular", "park_sleeper", "Person with no room for the night", .3, (32, 75), "Layers, worn shoes", "Paper bag, coat", (1, 1, 1, 2, 3), (1, 1, 1, 2, 3), 1, .5, ["Sitting on the plaza edge", "Reading a found paper", "Sitting on the plaza edge", "Settling by a wall out of the wind", "Asleep, out of the light"], None),
  K("mail_night", "truck_driver", "Post office night worker", .3, (25, 62), "Work shirt, sleeves rolled, badge on a chain", "Thermos, lunch pail", (3, 0, 1, 4, 5), (1, 0, 1, 3, 3), .8, .7, ["Off shift, for the subway", "", "Going in", "On the steps for a smoke", "On the steps, eating"], None),
 ]},
 "deuce_times": {"name": "42nd Street and Times Square", "areas": ["42nd Street", "Times Square"], "people": [
  K("terminal_commuter", "bus_terminal_crowd", "Commuter by bus", .4, (25, 64), OFF, "Briefcase, folded paper", (30, 5, 34, 4, 0), (3, 3, 4, 3, 0), .7, .9, ["Out of the terminal and east, in a stream", "Early bus", "West into the terminal, in a stream", "Late bus", ""], "terminal"),
  K("moviegoer", "deuce_crowd", "Moviegoer", .25, (25, 74), "Sport shirts, uniforms on leave, work clothes", "Ticket stub, soda, hot dog", (1, 12, 16, 24, 8), (1, 16, 22, 32, 11), .9, 1.1, ["Leaving the all-night house, blinking", "Reading the stills", "Choosing between two marquees", "Coming out, going in again next door", "Out of the last picture"], "lunch_34th"),
  K("theatergoer", "cab_fare_tourist", "Theatergoer", .55, (28, 78), "Good dress, light suit, a wrap in case of air-conditioning", "Tickets, folded program", (0, 3, 12, 16, 0), (0, 10, 14, 18, 0), .3, .8, ["", "Matinee days: early for the door", "Dinner before the curtain", "Curtain down, looking for a cab", ""], None),
  K("ticket_line", "shopper", "Person in the half-price line", .55, (25, 72), "Comfortable shoes, sun hat", "A paperback, a list of shows", (0, 10, 6, 0, 0), (0, 22, 9, 0, 0), .5, .7, ["", "Standing in line on the square", "Last tickets for tonight", "", ""], "booth_1973"),
  K("visitor", "cab_fare_tourist", "Visitor to the city", .5, (25, 76), "Bright sport shirts, slacks, new shoes", "Camera, folding map", (0, 9, 9, 10, 1), (1, 14, 12, 14, 2), .9, .5, ["Out before breakfast", "Looking up", "Looking up", "Looking at the lights", "Lost, cheerful"], "jaywalk_1973"),
  K("office", "office_lunch_crowd", "Office worker", .5, (25, 64), OFF, "Paper lunch bag", (3, 20, 5, 0, 0), (0, 1, 0, 0, 0), 0, .5, ["Coffee to go", "Lunch, errands, a look at the records", "To the subway", "", ""], None),
  K("stage_people", "hotel_bar_regular", "Stagehand, musician, wardrobe worker", .35, (25, 68), "Black trousers, white shirt; work shirt and keys", "Instrument case, garment bag", (0, 2, 6, 7, 1), (0, 5, 6, 7, 1), .3, .8, ["", "Load-in at the stage door", "Going in by the stage door", "Out for air at the stage door", "Late supper"], None),
  K("arcade", "arcade_patron", "Arcade and record-shop customer", .2, (25, 60), "T-shirt, light jacket", "Roll of quarters", (0, 3, 6, 8, 3), (0, 6, 8, 11, 4), .9, 1.1, ["", "In and out of the open fronts", "In and out of the open fronts", "Round the machines by the door", "Last game"], None),
  K("strip_worker", "strip_worker", "Woman or man working the avenue", .8, (25, 48), "Ordinary summer clothes, comfortable shoes, one good jacket", "Shoulder bag, umbrella, coffee", (0, 1, 3, 6, 5), (0, 1, 3, 7, 6), .8, .6, ["", "An errand like anybody's", "Talking with a friend by the luncheonette", "On the avenue, in pairs, watching the cars", "Coffee, counting the night, sharing a cab"], None),
  K("cart", "cart_vendor", "Vendor or peddler", .15, (28, 72), "Apron and cap, or a jacket with many pockets", "The cart, or a folding case", (1, 4, 5, 5, 0), (0, 5, 6, 6, 0), .9, .6, ["Pushing in", "Selling", "Selling", "Selling to the theater crowd", ""], None),
  K("cop", "beat_cop", "Patrolman", .05, (25, 58), "Summer uniform, short sleeves", "Nightstick, memo book", (1, 2, 2, 4, 3), (1, 2, 3, 4, 3), 1, 1, "Walking the block in pairs after dark", None),
  K("theater_porter", "office_cleaner", "Theater porter", .3, (28, 68), "Work clothes, rubber boots", "Hose, push broom", (4, 0, 0, 0, 3), (4, 0, 0, 0, 3), 1, .4, ["Hosing the sidewalk under the marquee", "", "", "", "Sweeping out the lobby"], None),
  K("night_worker", "bus_terminal_crowd", "Night worker waiting for a bus", .5, (25, 64), "Uniform under a light coat", "Lunch bag, folded coat", (4, 0, 1, 2, 5), (2, 0, 1, 2, 4), .8, .8, ["Going home as the others come", "", "Going on shift", "Going on shift", "Waiting for the first bus"], None),
 ]},
 "garment": {"name": "Garment District", "areas": ["Garment District"], "people": [
  K("operator", "garment_cutter", "Machine operator, presser or cutter", .65, (25, 70), "House dress or short-sleeve shirt, tape measure, flat shoes", "Lunch in a paper bag, scissors in a case", (24, 34, 16, 0, 0), (2, 2, 0, 0, 0), 0, .7, ["Into the freight entrances with a coffee", "Down on the sidewalk for lunch, on every ledge", "To the subway in groups", "", ""], "garment_noon"),
  K("rack_pusher", "garment_pushboy", "Rack and hand-truck pusher", .05, (25, 62), "T-shirt, work trousers, gloves in the pocket", "A rack of dresses, or a hand truck of bolts", (5, 12, 6, 0, 0), (1, 2, 0, 0, 0), 0, .8, ["First racks out", "In the street, not on the sidewalk", "Last racks in", "", ""], "racks_1973"),
  K("salesman", "wholesaler", "Showroom salesman or manufacturer", .2, (30, 70), "Good suit in this year's cut, jacket off by noon", "Swatch book, cigar", (3, 18, 5, 0, 0), (0, 1, 0, 0, 0), 0, .4, ["Coffee, first calls", "Standing in the sun in twos and threes, talking business", "Walking a buyer to a cab", "", ""], "garment_noon"),
  K("buyer", "cab_fare_businessman", "Out-of-town buyer", .6, (28, 64), "Smart suit or dress, comfortable shoes", "Order book, sample bag", (0, 6, 3, 0, 0), (0, 0, 0, 0, 0), 0, .7, ["", "Showroom to showroom", "Out of the last showroom", "", ""], None),
  K("truck", "truck_driver", "Truck driver or helper", .05, (25, 64), "Work shirt with a name patch, cap", "Cartons, bolts of cloth, a clipboard", (8, 9, 4, 1, 1), (1, 1, 0, 0, 0), 0, .9, ["Unloading at the dock", "Double-parked, arguing over a space", "Loading for the road", "Closing the truck", "Waiting for the dock to open"], "garment_trade"),
  K("coffee_cart", "cart_vendor", "Coffee or lunch cart vendor", .3, (28, 72), "Apron, paper cap", "The cart", (3, 4, 0, 0, 0), (0, 0, 0, 0, 0), 0, .8, ["A line at the urn", "Franks and cold soda", "", "", ""], None),
  K("scrap", "garment_pushboy", "Scrap and carton collector", .2, (30, 68), "Old work clothes", "Bale of cloth scraps, flattened cartons", (0, 1, 4, 2, 0), (0, 1, 0, 0, 0), 0, .4, ["", "Asking at the freight doors", "Sorting the piles at the curb", "Tying the last bale", ""], None),
  K("cleaner", "office_cleaner", "Loft and office cleaner", .75, (28, 66), "Grey work dress or coveralls", "Handbag, folded newspaper", (1, 0, 4, 3, 1), (0, 0, 0, 0, 0), 0, .9, ["Going home", "", "Going in as the others come out", "On the step for a breath of air", "To the subway in pairs"], "cleaners"),
  K("watchman", "night_watchman", "Night watchman", .05, (40, 72), "Guard uniform", "Flashlight, time clock", (0, 0, 1, 2, 2), (1, 1, 1, 2, 2), 1, .7, ["Off shift", "In the doorway", "Trying the doors", "Trying the doors", "On a chair inside the gate"], None),
  K("cop", "beat_cop", "Patrolman", .05, (25, 58), "Summer uniform, short sleeves", "Nightstick, ticket book", (1, 1, 1, 1, 1), (0, 1, 0, 1, 1), 1, 1, ["Moving trucks along", "Writing tickets", "Moving trucks along", "Walking past dark docks", "Walking past dark docks"], None),
  K("passer", "chelsea_resident", "Neighbor cutting through", .5, (25, 76), "Whatever was on the chair", "Grocery bag, dog leash", (1, 1, 2, 2, 0), (1, 3, 2, 1, 0), 1, .6, "Walking home on a quiet street", None),
 ]},
 "tenderloin": {"name": "The Tenderloin (Broadway and Sixth, 23rd to 33rd)", "areas": ["Tenderloin", "Flower District", "broadway wholesale"], "people": [
  K("hotel_resident", "sro_resident", "Resident of a single-room hotel", .4, (45, 82), "Cardigan or undershirt and suspenders; house dress, good brooch", "Folding chair, newspaper, transistor radio", (5, 6, 8, 5, 1), (5, 7, 8, 5, 1), 1, .2, ["Chairs out before the heat", "In the shade by the door", "The whole door out talking", "Too hot upstairs", "Cannot sleep"], "hotels"),
  K("wholesaler", "wholesaler", "Importer or novelty wholesaler", .2, (30, 70), "Shirtsleeves, vest, keys on a chain", "Roll-gate hook, cartons", (5, 6, 4, 0, 0), (1, 2, 0, 0, 0), .3, .7, ["Rolling up the gates", "In the doorway, talking price", "Pulling down the gates", "", ""], None),
  K("retail_buyer", "shopper", "Shopkeeper buying stock", .4, (28, 70), "Short sleeves, comfortable shoes", "Cartons tied with string", (1, 9, 2, 0, 0), (0, 5, 0, 0, 0), .6, .7, ["Early, for the best of it", "Shop to shop", "Loading the car", "", ""], None),
  K("florist", "florist_wholesaler", "Flower wholesaler or helper", .25, (25, 70), "Rubber apron, boots", "Pails, palms, long boxes", (9, 3, 0, 0, 2), (7, 2, 0, 0, 1), .2, 1, ["Half the sidewalk is a garden, selling hard", "Hosing down", "", "", "First truck, first pails"], None),
  K("fur_worker", "fur_worker", "Fur worker", .25, (28, 70), "White smock dusted with fur", "Garment bag, pelts over the shoulder", (4, 5, 2, 0, 0), (0, 0, 0, 0, 0), 0, .6, ["Going up", "Lunch by the door", "Going home", "", ""], None),
  K("office", "office_lunch_crowd", "Office or loft worker", .5, (25, 64), OFF, "Paper lunch bag", (8, 12, 9, 0, 0), (0, 1, 0, 0, 0), 0, .7, ["From the subway", "Lunch", "To the subway", "", ""], None),
  K("club_staff", "club_waitress", "Waitress, bartender, coat-check, musician", .6, (25, 56), "Work clothes under a light jacket", "Handbag, instrument case", (1, 0, 3, 3, 4), (1, 0, 3, 4, 5), .4, .9, ["The last one home", "", "Going in", "On the back step, shoes off", "Out together, looking for a cab"], None),
  K("night_out", "hotel_bar_regular", "Person out for the evening", .45, (25, 66), "Going-out clothes gone soft in the heat", "Matches, a jacket over the shoulder", (0, 0, 4, 9, 4), (0, 0, 5, 13, 7), .4, .7, ["", "", "First drink", "Door to door, laughing", "Deciding to go home"], None),
  K("lunch_regular", "lunch_counter_regular", "Luncheonette regular", .4, (30, 76), "Work shirt or old jacket", "Toothpick, racing form", (3, 4, 3, 1, 1), (2, 3, 2, 1, 1), .8, .9, ["In for eggs", "In for soup", "In for the meat loaf", "Coffee", "Coffee"], None),
  K("parked_car", "plainclothes", "Man in a parked car, waiting", .05, (30, 55), "Knit shirt, windbreaker", "Rolled newspaper", (0, 1, 1, 1, 1), (0, 0, 1, 1, 1), 1, 1, "Sitting in a car, reading the same page", None),
  K("sleeper", "park_sleeper", "Person with no room for the night", .3, (32, 75), "Layers, worn shoes", "Paper bag, coat", (1, 1, 1, 1, 2), (1, 1, 1, 1, 2), 1, .5, ["Folding a blanket away", "On a standpipe in the shade", "On a standpipe in the shade", "Settling in a doorway", "Asleep in a doorway"], None),
 ]},
 "fifth_murray": {"name": "Fifth Avenue and Murray Hill", "areas": ["Murray Hill", "5th Ave & W 34th St", "5th Ave & W 38th St", "5th Ave & W 42nd St"], "people": [
  K("office", "office_lunch_crowd", "Office worker", .5, (25, 64), OFF, "Briefcase or handbag; lunch bag at noon", (22, 40, 30, 1, 0), (1, 2, 1, 0, 0), .3, .7, ["Up from the subway, across the light, in", "Out for forty minutes: a sandwich, a window, a bench", "To the trains, jacket over the arm", "Worked late", ""], "lunch_34th"),
  K("shopper", "shopper", "Shopper", .7, (25, 78), "Summer dress, white gloves on a few; slacks and sandals", "A good shopping bag", (0, 18, 8, 0, 0), (0, 26, 7, 0, 0), .15, .6, ["", "Store to store on the shady side", "Looking for a cab", "", ""], "sunday_law"),
  K("visitor", "cab_fare_tourist", "Visitor to the city", .5, (25, 76), "Sport shirts, slacks, camera strap", "Camera, map, postcards", (1, 9, 6, 3, 0), (1, 13, 7, 4, 0), 1, .5, ["Out before breakfast", "On the library steps, looking up at the towers", "On the library steps, feet out of shoes", "Looking at the lit tower", ""], None),
  K("reader", "night_reader", "Library reader", .5, (25, 80), "Cardigan, glasses", "Books under the arm", (0, 4, 3, 0, 0), (0, 5, 1, 0, 0), .2, .8, ["", "On the steps with a book and an apple", "Out as it closes", "", ""], None),
  K("resident", "holiday_stroller", "Murray Hill resident", .55, (30, 84), "Pressed, light, a little out of date", "Dog leash, small grocery bag", (4, 3, 6, 4, 0), (4, 6, 6, 4, 0), 1.1, .5, ["Dog, paper, home", "Errands on Third", "Evening walk", "Last walk with the dog", ""], None),
  K("doorman", "hotel_bellhop", "Doorman or building porter", .05, (28, 68), "Uniform jacket, cap", "Hose, brass polish, whistle", (4, 3, 4, 3, 1), (4, 3, 3, 3, 1), 1, 1, ["Hosing the sidewalk", "At the door", "Whistling for cabs", "At the door", "Inside, by the lamp"], None),
  K("messenger", "truck_driver", "Messenger on foot or bicycle", .15, (25, 60), "T-shirt, flat cap, trouser clips", "Flat envelopes, layout portfolio", (2, 7, 3, 0, 0), (0, 0, 0, 0, 0), 0, 1, ["First run", "Between the agencies, against the lights", "Last envelopes", "", ""], "jaywalk_1973"),
  K("cart", "cart_vendor", "Cart vendor or peddler", .15, (28, 72), "Apron and cap", "The cart", (1, 4, 2, 0, 0), (0, 4, 2, 0, 0), .8, .6, ["Pushing in", "Selling by the steps", "Selling by the steps", "", ""], None),
  K("cleaner", "office_cleaner", "Office cleaner", .8, (28, 66), "Grey work dress or coveralls", "Handbag, flat shoes in a bag", (1, 0, 6, 3, 3), (0, 0, 1, 0, 0), 0, .9, ["Going home", "", "Going in as the offices empty", "At the bus stop after a short shift", "To the subway in a group"], "cleaners"),
  K("cop", "beat_cop", "Patrolman", .05, (25, 58), "Summer uniform, short sleeves", "Nightstick, memo book", (1, 2, 2, 1, 1), (1, 1, 1, 1, 1), 1, 1, "At the crossing, waving the avenue on", None),
  K("park_edge", "park_dealer", "Man at the park's edge", .1, (25, 48), "Army-surplus jacket, sneakers", "Paperback", (0, 3, 3, 2, 1), (0, 3, 3, 2, 1), 1, .4, ["", "On the park wall by 42nd St; office people cross over", "On the park wall by 42nd St", "By the park gate", "By the park gate"], "bryant"),
 ]},
 "madison_square": {"name": "Madison Square", "areas": ["Madison Square", "Flatiron"], "people": [
  K("insurance", "bank_teller", "Insurance clerk", .6, (25, 64), "Neat blouse or white shirt and tie", "Handbag, sandwich in wax paper", (26, 24, 22, 0, 0), (0, 0, 0, 0, 0), 0, .6, ["In before the clock strikes", "On the east side benches for exactly half an hour", "Out all at once, to the subway", "", ""], None),
  K("toy_trade", "wholesaler", "Toy and novelty trade", .3, (28, 68), "Light suit, loud tie", "Sample case", (2, 9, 4, 0, 0), (0, 0, 0, 0, 0), 0, .7, ["Opening the showroom", "Between showrooms", "Drinks with a buyer", "", ""], None),
  K("park_regular", "park_sleeper", "Bench regular", .25, (35, 78), "Layers despite the heat", "Paper bag, folded coat", (3, 4, 4, 4, 5), (3, 5, 5, 4, 5), 1, .3, ["Waking up, folding the coat", "Moving with the shade", "Reading a found paper", "Settling in", "Asleep on the benches"], "madison_park"),
  K("neighbor", "holiday_stroller", "Neighbor with a dog or a book", .55, (25, 80), "Sport shirt, sandals, house dress", "Leash, paperback", (3, 3, 6, 2, 0), (4, 9, 8, 3, 0), 1.1, .4, ["Dog before work", "On a bench, in the sun", "Dog after work", "Last walk, along the lit side", ""], None),
  K("passer", "chelsea_resident", "Person crossing the square", .5, (25, 74), "Everyday summer clothes", "Bag, newspaper", (6, 8, 9, 3, 1), (2, 8, 6, 3, 1), .9, .7, "Crossing between Fifth, Broadway and 23rd", None),
  K("shine", "cart_vendor", "Shoeshine man or cart vendor", .1, (35, 74), "Apron, rag in the pocket", "Shine box, or the cart", (2, 3, 2, 0, 0), (0, 2, 1, 0, 0), .5, .3, ["First shines by the cigar store", "Working", "Last customer", "", ""], None),
  K("dealer", "park_dealer", "Man by the fountain", .1, (25, 45), "Light jacket, sneakers", "Paperback", (0, 1, 2, 2, 1), (0, 2, 2, 2, 1), 1, .3, ["", "Near the fountain, hands in pockets", "Near the fountain", "By the south gate", "By the south gate"], "madison_park"),
  K("gardener", "truck_driver", "Park worker", .2, (28, 64), "Green work clothes", "Rake, canvas bag", (2, 1, 0, 0, 0), (1, 1, 0, 0, 0), .5, .3, ["Emptying baskets", "Raking what grass there is", "", "", ""], None),
  K("cleaner", "office_cleaner", "Office cleaner", .8, (28, 66), "Grey work dress or coveralls", "Handbag, flat shoes", (1, 0, 5, 3, 2), (0, 0, 0, 0, 0), 0, .9, ["Going home", "", "Going in", "On the steps for air", "To the subway"], "cleaners"),
  K("watchman", "night_watchman", "Night watchman", .05, (40, 72), "Guard uniform", "Flashlight, time clock", (0, 0, 0, 1, 1), (1, 1, 1, 1, 1), 1, .7, ["At the lobby door", "At the lobby door", "At the lobby door", "On the tower steps", "On the tower steps"], None),
  K("cop", "beat_cop", "Patrolman", .05, (25, 58), "Summer uniform, short sleeves", "Nightstick", (1, 1, 1, 1, 0), (0, 1, 1, 1, 0), 1, 1, "Along the Fifth Avenue side", None),
 ]},
}
districts = []
for did, d in D.items():
    keys, slots = set(), {}
    kinds = []
    for (k, arch, job, women, ages, wear, carry, wk, sat, sunf, rain, doing, src) in d["people"]:
        assert k not in keys, (did, k); keys.add(k)
        assert (C / "npc_archetypes" / f"{arch}.json").exists(), arch
        assert ages[0] >= 25 and len(wk) == len(sat) == 5 and 0 <= women <= 1, (did, k)
        assert src is None or src in SOURCES, src
        sun = [round(n * sunf) for n in sat]
        doing = [doing] * 5 if isinstance(doing, str) else doing
        for i in range(5): assert doing[i] or not (wk[i] or sat[i]), (did, k, HOURS[i], "no doing")
        kinds.append({"id": k, "archetype": f"npc.{arch}", "job": job, "women": women, "ages": list(ages), "wearing": wear, "carrying": carry, "rain": rain, "basis": src or "estimate",
                      "at": [{"time": HOURS[i], "weekday": wk[i], "saturday": sat[i], "sunday": sun[i], "doing": doing[i]} for i in range(5) if wk[i] or sat[i] or sun[i]]})
    tot = {day: [sum(next((a[day] for a in k["at"] if a["time"] == h), 0) for k in kinds) for h in HOURS] for day in ("weekday", "saturday", "sunday")}
    districts.append({"id": did, "name": d["name"], "areas": d["areas"], "totals": tot, "people": kinds})
# Indoors: the places interiors built that the crowd leaves empty (interiors' tests/slotRoles.test.ts, UNFILLED; asked for by interiors 2, 24 Dec).
# R(room, role, places built, archetype, who, women, ages, wearing, carrying, weekday, saturday, sunday, doing). A count never exceeds the places.
def R(room, role, places, arch, job, women, ages, wear, carry, wk, sat, sun, doing): return (room, role, places, arch, job, women, ages, wear, carry, wk, sat, sun, doing)
PENN, GC, PA = "interior.penn_station_concourse", "interior.grand_central_concourse", "interior.pennsylvania_ballroom"
ROOMS = [
 R("interior.moss_barbers", "customer_wait", 4, "garment_cutter", "Customer waiting for the chair", .05, (25, 78), "Short sleeves, work trousers, hat on the hook", "Folded paper, a magazine from the pile",
   (0, 2, 3, 0, 0), (0, 4, 2, 0, 0), (0, 0, 0, 0, 0), ["", "Lunch-hour trim, reading the paper", "Home from work, talking over the radio", "", ""]),
 R(PENN, "shoeshine", 1, "cart_vendor", "Shoeshine man", .05, (32, 74), "Waistcoat over rolled sleeves, apron", "Brushes, rag", (1, 1, 1, 0, 0), (1, 1, 1, 0, 0), (0, 1, 1, 0, 0), ["Popping the rag for the first trains", "Working, or folding rags", "Last shines before the trains home", "", ""]),
 R(PENN, "penn_porter", 3, "penn_porter", "Redcap", 0, (28, 66), "Red cap, porter's jacket", "Luggage cart", (3, 2, 3, 2, 0), (3, 3, 3, 2, 0), (2, 2, 3, 2, 0), ["Meeting the night trains", "Leaning on the cart, watching the board", "Loading for the evening trains", "Last long-distance train", ""]),
 R(PENN, "info_clerk", 1, "token_clerk", "Information clerk", .4, (28, 64), "White shirt or blouse, dark tie or bow, badge", "Timetables", (1, 1, 1, 1, 1), (1, 1, 1, 1, 1), (1, 1, 1, 1, 1), "Answering the same question"),
 R(PENN, "commuter", 6, "evening_commuter", "Commuter standing under the board", .35, (25, 64), OFF, "Briefcase or handbag, folded paper", (4, 2, 6, 2, 0), (1, 2, 3, 2, 0), (1, 2, 3, 2, 0), ["Just off the train, finding the stairs", "Early for a train", "Eyes on the board, waiting for the track", "Waiting for the late train", ""]),
 R(GC, "npc.gc_commuter", 48, "gc_commuter", "Commuter crossing the floor", .35, (25, 66), OFF, "Briefcase or handbag, folded paper", (24, 12, 34, 7, 0), (6, 13, 12, 7, 0), (4, 9, 12, 5, 0), ["Off the trains, straight across to the doors", "Meeting somebody at the clock", "Half running, eyes on the board", "Late train, tired walk", ""]),
 R(GC, "npc.gc_redcap", 2, "gc_redcap", "Redcap", 0, (28, 66), "Red cap, porter's jacket, numbered badge", "Luggage cart", (2, 2, 2, 1, 0), (2, 2, 2, 1, 0), (1, 2, 2, 1, 0), ["By the gates for the night trains", "At the stand", "Moving trunks through the crowd", "At the stand, sitting on the cart", ""]),
 R(GC, "info_clerk", 8, "token_clerk", "Information clerk", .4, (28, 64), "White shirt or blouse, dark tie or bow, badge", "Timetables", (4, 3, 5, 2, 0), (2, 3, 3, 2, 0), (2, 2, 3, 1, 0), ["Two lines each, never looking up", "Filling the timetable racks", "Calling track numbers", "One window lit on each side", ""]),
 R(GC, "shoeshine", 2, "cart_vendor", "Shoeshine man", .05, (32, 74), "Waistcoat over rolled sleeves, apron", "Brushes, rag", (2, 1, 2, 0, 0), (1, 1, 1, 0, 0), (0, 0, 0, 0, 0), ["Popping the rag", "Working, or folding rags", "Last shines", "", ""]),
 R(GC, "vendor", 2, "cart_vendor", "Newsstand or flower stand keeper", .45, (28, 70), "Apron over a short-sleeve shirt", "Change apron", (1, 2, 2, 1, 0), (1, 2, 2, 1, 0), (1, 1, 1, 0, 0), ["Cutting the string on the bundles", "Selling", "Selling without looking up", "Counting the till", ""]),
 R("interior.fifth_ave_tower", "elevator_starter", 1, "hotel_bellhop", "Elevator starter", .1, (35, 66), "Building uniform, brass buttons, white gloves", "Clicker, call board", (1, 1, 1, 0, 0), (0, 1, 0, 0, 0), (0, 0, 0, 0, 0), ["Filling the cars, clicking them off", "Sending the lunch crowd down", "Sending the last cars home", "", ""]),
 R(PA, "bellhop", 2, "hotel_bellhop", "Bellhop", .1, (25, 62), "Bellhop jacket, pillbox cap", "Luggage cart", (1, 1, 2, 2, 0), (1, 1, 2, 2, 0), (1, 1, 1, 1, 0), ["Checkouts, bags to the curb", "By the desk", "Arrivals", "Holding the ballroom door", ""]),
 R(PA, "hotel_guest", 4, "cab_fare_tourist", "Hotel guest in the lobby", .45, (25, 76), "Traveling clothes; light suit or summer dress by evening", "Room key, folding map, coat", (2, 2, 3, 3, 1), (2, 3, 4, 3, 1), (3, 2, 2, 2, 0), ["Paying the bill", "Reading the map", "Waiting for the rest of the party", "Back from the theater", "Asking for the key"]),
 R(PA, "banquet_guest", 4, "trade_dinner_guest", "Dinner guest", .45, (28, 74), "Dinner jackets and cocktail dresses", "Program, place card", (0, 0, 2, 4, 0), (0, 0, 2, 4, 0), (0, 0, 0, 0, 0), ["", "", "Finding the place card", "Coffee and speeches", ""]),
]
OPEN = {i["id"]: i["hours"] for i in json.loads((C / "interiors.json").read_text())["interiors"]}
rooms = []
for (room, role, places, arch, job, women, ages, wear, carry, wk, sat, sun, doing) in ROOMS:
    assert room in OPEN and (C / "npc_archetypes" / f"{arch}.json").exists(), (room, arch)
    doing = [doing] * 5 if isinstance(doing, str) else doing
    assert ages[0] >= 25 and all(len(x) == 5 and max(x) <= places for x in (wk, sat, sun, )) and len(doing) == 5, (room, role)
    for i in range(5): assert bool(doing[i]) == bool(wk[i] or sat[i] or sun[i]), (room, role, HOURS[i])
    rooms.append({"interior": room, "role": role, "places": places, "archetype": f"npc.{arch}", "job": job, "women": women, "ages": list(ages), "wearing": wear, "carrying": carry, "basis": "estimate",
                  "at": [{"time": HOURS[i], "weekday": wk[i], "saturday": sat[i], "sunday": sun[i], "doing": doing[i]} for i in range(5) if doing[i]]})
doc = {"_note": "Who is on the street in the six new districts. A number is about how many are in sight at once on the district's busiest block, both sidewalks "
       "together; quieter blocks take a third to a half. Between two hours, blend. `rain` multiplies a row's number when it rains. `women` is the share of women; "
       "faces, builds and ages are to be mixed inside every job, and no job belongs to one people. `areas` are the names sim already resolves; where two overlap, the "
       "smaller district wins. `basis` names a source for the row's presence or habit, never for its number: no source found gives a head count or an hourly picture "
       "for the 1970s, so all numbers and most hours are estimates to be tuned by eye. Built by narrative/tools/district_life.py.",
       "hours": HOURS, "minimumAge": 25, "sources": {k: {"url": u, "says": t} for k, (u, t) in SOURCES.items()}, "districts": districts,
       "_rooms": "Indoors. `role` is the name on the place interiors built, `places` how many there are at the best quality (fewer places: keep the share). The number is how many of them are taken, not a head count of the hall. "
                 "All estimates. Opening hours in interiors.json win over a blend between two hours.", "rooms": rooms}
s = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"
p = C / "district_life.json"
if "--check" in sys.argv: sys.exit(0 if p.read_text() == s else "district_life.json is out of date")
p.write_text(s)
print(len(rooms), "indoor rows")
for d in districts: print(d["id"], len(d["people"]), d["totals"])
