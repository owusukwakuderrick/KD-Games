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

// GAME SEARCH
const searchInput = document.getElementById("game-search");
const searchBtn = document.getElementById("search-btn");
const gameCards = document.querySelectorAll(".game-card");

function searchGames() {

    const searchValue = searchInput.value.toLowerCase().trim();

    gameCards.forEach(card => {

        const gameName = card.textContent.toLowerCase();

        if (gameName.includes(searchValue)) {
            card.style.display = "block";
        } else {
            card.style.display = "none";
        }

    });

}

if (searchBtn && searchInput) {
    searchBtn.addEventListener("click", searchGames);

    searchInput.addEventListener("keyup", event => {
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

        if (game.image_url) {
            const image = document.createElement("img");

            image.src = game.image_url.replace(/%253A/g, "%3A");
            image.alt = game.title || "Game image";
            image.className = "dynamic-image";

            image.onerror = () => {
                imageArea.textContent = "🎮";
            };

            imageArea.appendChild(image);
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

    let games = [];

    try {
        games = JSON.parse(
            localStorage.getItem("kdGamesLibrary") || "[]"
        );
    } catch (error) {
        console.error("Unable to load games:", error);
        return;
    }

    const ratedGames = [];

    games.forEach(game => {

        let reviews = [];

        try {
            reviews = JSON.parse(
                localStorage.getItem("kdGameReviews_" + game.id) || "[]"
            );
        } catch (error) {
            reviews = [];
        }

        if (!Array.isArray(reviews) || reviews.length === 0) return;

        const validReviews = reviews.filter(review =>
            Number.isFinite(Number(review.rating)) &&
            Number(review.rating) > 0
        );

        if (validReviews.length === 0) return;

        const total = validReviews.reduce(
            (sum, review) => sum + Number(review.rating),
            0
        );

        ratedGames.push({
            game,
            average: total / validReviews.length,
            count: validReviews.length
        });
    });

    ratedGames.sort((a, b) =>
        b.average - a.average || b.count - a.count
    );

    const topGames = ratedGames.slice(0, 6);

    container.replaceChildren();

    if (topGames.length === 0) {
        container.textContent = "No rated games yet.";
        return;
    }

    for (const item of topGames) {

        const game = item.game;

        const card = document.createElement("div");
        card.className = "game-card";

        const link = document.createElement("a");
        link.href = "game-details.html?id=" +
            encodeURIComponent(game.id);

        const imageBox = document.createElement("div");
        imageBox.className = "game-image";

        const img = document.createElement("img");
        img.alt = game.name || game.title || "Game image";

        img.onerror = function() {
            this.style.display = "none";
            imageBox.textContent = "🎮";
        };

        imageBox.appendChild(img);

        const name = document.createElement("h3");
        name.textContent = game.name || game.title || "Untitled Game";

        const rating = document.createElement("p");
        rating.textContent =
            "⭐ " + item.average.toFixed(1) +
            " / 5 (" + item.count + " reviews)";

        link.append(imageBox, name, rating);
        card.appendChild(link);
        container.appendChild(card);

        // SUPPORT BOTH OLD AND SUPABASE IMAGE FIELDS
        const imageURL = game.image || game.image_url || "";

        // LOAD IMAGE FROM INDEXEDDB IF AVAILABLE
        if (game.imageFileId) {

            try {
                const request = indexedDB.open("kdGamesFiles", 1);

                request.onsuccess = function() {

                    const db = request.result;

                    if (!db.objectStoreNames.contains("files")) {
                        db.close();
                        img.src = imageURL;
                        return;
                    }

                    const transaction = db.transaction("files", "readonly");
                    const store = transaction.objectStore("files");
                    const getRequest = store.get(game.imageFileId);

                    getRequest.onsuccess = function() {

                        const file = getRequest.result;

                        if (file && file.blob) {

                            img.src = URL.createObjectURL(file.blob);

                        } else {

                            img.src = imageURL;

                        }

                        db.close();
                    };

                    getRequest.onerror = function() {
                        db.close();
                        img.src = imageURL;
                    };
                };

                request.onerror = function() {
                    img.src = imageURL;
                };

            } catch (error) {
                img.src = imageURL;
            }

        } else {

            img.src = imageURL;

        }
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

    const games = JSON.parse(
        localStorage.getItem("kdGamesLibrary") || "[]"
    );

    const downloads = JSON.parse(
        localStorage.getItem("kdGameDownloads") || "{}"
    );

    const popularGames = games
        .map(game => ({
            game: game,
            count: Number(downloads[game.id]) || 0
        }))
        .filter(item => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

    container.replaceChildren();

    if (popularGames.length === 0) {
        container.textContent = "No downloads recorded yet.";
        return;
    }

    for (const item of popularGames) {

        const game = item.game;

        const card = document.createElement("div");
        card.className = "game-card";

        const link = document.createElement("a");
        link.href = "game-details.html?id=" +
            encodeURIComponent(game.id);

        const imageBox = document.createElement("div");
        imageBox.className = "game-image";

        const img = document.createElement("img");
        img.alt = game.name;
        img.loading = "lazy";

        imageBox.appendChild(img);

        const name = document.createElement("h3");
        name.textContent = game.name;

        const count = document.createElement("p");
        count.textContent =
            "🔥 " + item.count + " download clicks";

        link.append(imageBox, name, count);
        card.appendChild(link);
        container.appendChild(card);

        if (game.imageFileId) {

            try {
                const record = await new Promise((resolve, reject) => {

                    const request = indexedDB.open("kdGamesFiles", 1);

                    request.onsuccess = function() {
                        const db = request.result;

                        if (!db.objectStoreNames.contains("files")) {
                            db.close();
                            resolve(null);
                            return;
                        }

                        const transaction = db.transaction(
                            "files", "readonly"
                        );

                        const getRequest = transaction
                            .objectStore("files")
                            .get(game.imageFileId);

                        getRequest.onsuccess = function() {
                            resolve(getRequest.result || null);
                            db.close();
                        };

                        getRequest.onerror = function() {
                            reject(getRequest.error);
                            db.close();
                        };
                    };

                    request.onerror = function() {
                        reject(request.error);
                    };
                });

                if (record && record.blob) {
                    img.src = URL.createObjectURL(record.blob);
                } else {
                    img.src = game.image || "";
                }

            } catch (error) {
                img.src = game.image || "";
            }

        } else {
            img.src = game.image || "";
        }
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
