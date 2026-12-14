import { supabase } from "./supabase.js";
console.log("KD GAMES SCRIPT IS RUNNING");
// MOBILE MENU
const menuBtn = document.getElementById("menu-btn");
const navbar = document.querySelector(".navbar");

if (menuBtn && navbar) {
    menuBtn.addEventListener("click", () => {
        navbar.classList.toggle("active");
    });
}

// CLOSE MENU AFTER CLICKING A LINK
document.querySelectorAll(".navbar a").forEach(link => {
    link.addEventListener("click", () => {
        navbar.classList.remove("active");
    });
});

// HOMEPAGE GAME SEARCH
const searchInput = document.getElementById("game-search");
const searchBtn = document.getElementById("search-btn");

function searchGames() {
    const searchValue = searchInput.value.toLowerCase().trim();

    // Get the latest homepage game cards
    const gameCards = document.querySelectorAll("#homepage-games .game-card");

    gameCards.forEach(card => {
        const gameName = card.textContent.toLowerCase();

        card.style.display = gameName.includes(searchValue) ? "" : "none";
    });
}

if (searchBtn && searchInput) {
    searchBtn.addEventListener("click", searchGames);

    searchInput.addEventListener("input", searchGames);

    searchInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            searchGames();
        }
    });
}
// CATEGORY INTERACTION
const categories = document.querySelectorAll(".category-card");

categories.forEach(category => {

    category.addEventListener("click", () => {

        const categoryName = category.textContent.trim();

        alert("You selected: " + categoryName +
              ". More games coming soon!");

    });

});

// CURRENT YEAR IN FOOTER
const footer = document.querySelector(".footer");

if (footer) {
    const yearText = footer.querySelector("p:last-child");

    if (yearText) {
        yearText.textContent =
            "© " + new Date().getFullYear() +
            " KD Games. All Rights Reserved.";
    }
}


// HOMEPAGE DYNAMIC GAMES
const homepageGames = document.getElementById("games-container");

if (homepageGames) {

    const DB_NAME = "kdGamesFiles";
    const STORE_NAME = "files";
    const activeHomepageURLs = [];

    function openHomepageDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);

            request.onupgradeneeded = () => {
                const db = request.result;

                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async function getHomepageImage(fileId) {
        const db = await openHomepageDB();

        try {
            return await new Promise((resolve, reject) => {
                const transaction = db.transaction(
                    STORE_NAME,
                    "readonly"
                );

                const request = transaction
                    .objectStore(STORE_NAME)
                    .get(fileId);

                request.onsuccess = () => {
                    resolve(request.result?.blob || null);
                };

                request.onerror = () => reject(request.error);
            });
        } finally {
            db.close();
        }
    }

   
async function loadHomepageGames() {

    homepageGames.replaceChildren();

    const { data: savedGames, error } = await supabase
        .from("games")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(6);

    if (error) {
        console.error("Unable to load homepage games:", error);
        homepageGames.textContent = "Unable to load games. Please try again.";
        return;
    }

    if (!savedGames || savedGames.length === 0) {
        homepageGames.textContent =
            "No games available yet. Please check back soon.";
        return;
    }

    for (const game of savedGames) {

        const card = document.createElement("div");
        card.className = "game-card";

        const imageArea = document.createElement("div");
        imageArea.className = "game-image";

        const info = document.createElement("div");
        info.className = "game-info";

        const title = document.createElement("h3");
        title.textContent = game.title || "Untitled Game";

        const platform = document.createElement("p");
        platform.textContent =
            (game.platform || "Unknown").toUpperCase() + " Game";

        const details = document.createElement("a");
        details.href =
    "game-details.html?id=" +
    encodeURIComponent(game.legacy_id || game.id);

        details.textContent = "View Details";

        info.append(title, platform, details);
        card.append(imageArea, info);
        homepageGames.appendChild(card);

        const img = document.createElement("img");

img.alt = game.title || "Game image";
img.className = "dynamic-image";
img.loading = "lazy";

img.style.width = "100%";
img.style.height = "100%";
img.style.objectFit = "cover";

if (game.image_url && game.image_url.trim() !== "") {

    img.src = game.image_url.trim();

    img.onerror = function() {
        console.error("Game image failed to load:", game.image_url);
        imageArea.replaceChildren();
        imageArea.textContent = "🎮";
    };

    imageArea.appendChild(img);

} else {

    imageArea.textContent = "🎮";

}
    }
}
loadHomepageGames();

    window.addEventListener("pagehide", () => {
        activeHomepageURLs.forEach(url => {
            URL.revokeObjectURL(url);
        });
    });
}

// ==============================
// KD GAMES - TOP RATED GAMES
// ==============================



async function loadTopRatedGames() {

    const container = document.getElementById("top-rated-container");

    if (!container) return;

    try {
        const { data: games, error: gamesError } = await supabase
            .from("games")
            .select("id, legacy_id, title, image_url")
            .order("created_at", { ascending: false });

        if (gamesError) throw gamesError;

        const { data: reviews, error: reviewsError } = await supabase
            .from("game_reviews")
            .select("game_id, rating");

        if (reviewsError) throw reviewsError;

        const ratings = {};

        reviews.forEach(review => {

            const id = String(review.game_id);
            const rating = Number(review.rating);

            if (!Number.isFinite(rating) || rating <= 0) return;

            if (!ratings[id]) {
                ratings[id] = [];
            }

            ratings[id].push(rating);
        });

        const ratedGames = games
            .map(game => {

                const gameReviews = ratings[String(game.id)] || [];

                if (gameReviews.length === 0) return null;

                const total = gameReviews.reduce(
                    (sum, rating) => sum + rating, 0
                );

                return {
                    game,
                    average: total / gameReviews.length,
                    count: gameReviews.length
                };
            })
            .filter(Boolean);

        ratedGames.sort((a, b) =>
            b.average - a.average || b.count - a.count
        );

        const topGames = ratedGames.slice(0, 6);

        container.replaceChildren();

        if (topGames.length === 0) {
            container.textContent = "No rated games yet.";
            return;
        }

        topGames.forEach(item => {

            const game = item.game;

            const card = document.createElement("div");
            card.className = "game-card";

            const link = document.createElement("a");

            link.href = "game-details.html?id=" +
                encodeURIComponent(game.legacy_id || String(game.id));

            const imageBox = document.createElement("div");
            imageBox.className = "game-image";

            if (game.image_url) {

                const img = document.createElement("img");

                img.src = game.image_url;
                img.alt = game.title || "Game image";
                img.className = "dynamic-image";

                img.onerror = function() {
                    this.style.display = "none";
                    imageBox.textContent = "🎮";
                };

                imageBox.appendChild(img);

            } else {

                imageBox.textContent = "🎮";

            }

            const name = document.createElement("h3");
            name.textContent = game.title || "Untitled Game";

            const rating = document.createElement("p");

            rating.textContent =
                "⭐ " + item.average.toFixed(1) +
                " / 5 (" + item.count + " reviews)";

            link.append(imageBox, name, rating);

            card.appendChild(link);
            container.appendChild(card);

        });

    } catch (error) {

        console.error("Top Rated Games error:", error);

        container.textContent =
            "Unable to load top rated games. Please try again later.";

    }
}

loadTopRatedGames();


// ==============================
// KD GAMES - MOST DOWNLOADED
// ==============================

async function loadMostDownloadedGames() {

    const container = document.getElementById(
        "most-downloaded-container"
    );

    if (!container) return;

    container.replaceChildren();
    container.textContent = "Loading most downloaded games...";

    try {

        // GET DOWNLOAD RECORDS FROM SUPABASE
        const { data: downloadRecords, error: downloadError } =
            await supabase
                .from("game_downloads")
                .select("game_id");

        if (downloadError) throw downloadError;

        if (!downloadRecords || downloadRecords.length === 0) {
            container.textContent = "No downloads recorded yet.";
            return;
        }

        // COUNT DOWNLOADS FOR EACH GAME
        const downloadCounts = {};

        downloadRecords.forEach(record => {

            const id = record.game_id;

            downloadCounts[id] =
                (downloadCounts[id] || 0) + 1;

        });

        // SORT GAMES BY DOWNLOAD COUNT
        const popularIds = Object.entries(downloadCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);

        const gameIds = popularIds.map(item => Number(item[0]));

        // GET GAME INFORMATION FROM SUPABASE
        const { data: games, error: gamesError } = await supabase
            .from("games")
            .select("*")
            .in("id", gameIds);

        if (gamesError) throw gamesError;

        if (!games || games.length === 0) {
            container.textContent = "No games available.";
            return;
        }

        // MATCH GAMES WITH THEIR DOWNLOAD COUNTS
        const popularGames = popularIds
            .map(([id, count]) => {

                const game = games.find(
                    item => Number(item.id) === Number(id)
                );

                return game ? { game, count } : null;

            })
            .filter(Boolean);

        container.replaceChildren();

        // DISPLAY THE SIX MOST DOWNLOADED GAMES
        popularGames.forEach(item => {

            const game = item.game;

            const card = document.createElement("div");
            card.className = "game-card";

            const link = document.createElement("a");
            link.href = "game-details.html?id=" +
                encodeURIComponent(game.legacy_id || game.id);

            const imageBox = document.createElement("div");
            imageBox.className = "game-image";

            const img = document.createElement("img");
            img.alt = game.title || "Game image";
            img.loading = "lazy";

            img.style.width = "100%";
            img.style.height = "100%";
            img.style.objectFit = "cover";

            if (game.image_url) {

                img.src = game.image_url.replace(
                    /%253A/gi, "%3A"
                );

                img.onerror = function() {
                    imageBox.replaceChildren();
                    imageBox.textContent = "🎮";
                };

                imageBox.appendChild(img);

            } else {

                imageBox.textContent = "🎮";

            }

            const name = document.createElement("h3");
            name.textContent = game.title || "Untitled Game";

            const count = document.createElement("p");
            count.textContent =
                "🔥 " + item.count + " download clicks";

            link.append(imageBox, name, count);
            card.appendChild(link);
            container.appendChild(card);

        });

        if (popularGames.length === 0) {
            container.textContent = "No downloads recorded yet.";
        }

    } catch (error) {

        console.error(
            "Unable to load most downloaded games:",
            error
        );

        container.textContent =
            "Unable to load most downloaded games. Please try again.";

    }
}

loadMostDownloadedGames();
// ==================================
// DYNAMIC HOMEPAGE CATEGORIES
// ==================================

function loadHomepageCategories() {

    const container = document.getElementById("categories-container");

    // Only run on the homepage
    if (!container) return;

    let categories = [];

    try {
        categories = JSON.parse(
            localStorage.getItem("kdGamesCategories") || "[]"
        );
    } catch (error) {
        console.error("Unable to load categories:", error);
    }

    container.innerHTML = "";

    if (categories.length === 0) {
        container.textContent = "No categories available yet.";
        return;
    }

    const categoryIcons = {
        "action": "⚔️",
        "adventure": "🗺️",
        "racing": "🏎️",
        "sports": "⚽",
        "open world": "🌍",
        "strategy": "♟️",
        "shooting": "🎯",
        "simulation": "🏗️",
        "horror": "👻"
    };

    categories.forEach(category => {

        const link = document.createElement("a");

        link.href = "games.html?category=" +
            encodeURIComponent(category);

        link.className = "category-card";

        const icon = document.createElement("span");

        icon.textContent =
            categoryIcons[category.toLowerCase()] || "🎮";

        const heading = document.createElement("h3");

        heading.textContent = category;

        link.append(icon, heading);

        container.appendChild(link);
    });
}

// LOAD HOMEPAGE CATEGORIES
loadHomepageCategories();
