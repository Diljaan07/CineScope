
// =====================================
// 1. API CONFIGURATION
// =====================================

const API_KEY = "7e4e8e7da98171a0f138944ee001d9f0";

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";


// =====================================
// 2. SELECT HTML ELEMENTS
// =====================================

const movieGrid = document.getElementById("movieGrid");
const favoritesGrid = document.getElementById("favoritesGrid");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const genreFilters = document.getElementById("genreFilters");
const sortMovies = document.getElementById("sortMovies");

const movieModal = document.getElementById("movieModal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");


// =====================================
// 3. APPLICATION DATA
// =====================================

let movies = [];
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let currentGenre = "all";


// =====================================
// 4. FETCH MOVIES FROM API
// =====================================

async function fetchMovies() {

    movieGrid.innerHTML = `
        <div class="loading-message">Loading movies...</div>
    `;

    try {

        const response = await fetch(
            `${BASE_URL}/movie/popular?api_key=${API_KEY}`
        );

        if (!response.ok) {
            throw new Error("Unable to fetch movies");
        }

        const data = await response.json();

        movies = data.results;

        displayMovies(movies);

    } catch (error) {

        movieGrid.innerHTML = `
            <div class="error-message">
                Failed to load movies. Check your API key and internet connection.
            </div>
        `;

        console.error(error);
    }
}


// =====================================
// 5. DISPLAY MOVIES
// =====================================

function displayMovies(movieList) {

    movieGrid.innerHTML = "";

    if (movieList.length === 0) {

        movieGrid.innerHTML = `
            <div class="empty-message">
                No movies found!
            </div>
        `;

        return;
    }

    movieList.forEach(movie => {

        const poster = movie.poster_path
            ? IMAGE_URL + movie.poster_path
            : "https://placehold.co/300x450?text=No+Poster";

        const isFavorite = favorites.some(
            fav => fav.id === movie.id
        );

        const card = document.createElement("div");

        card.classList.add("movie-card");

        card.innerHTML = `
            <img
                src="${poster}"
                alt="${movie.title}"
                class="movie-poster"
            >

            <div class="movie-info">

                <h3>${movie.title}</h3>

                <div class="movie-meta">
                    <span class="movie-rating">
                        ⭐ ${movie.vote_average.toFixed(1)}
                    </span>

                    <span>
                        ${movie.release_date
                            ? movie.release_date.split("-")[0]
                            : "N/A"}
                    </span>
                </div>

                <button class="favorite-btn ${isFavorite ? "favorited" : ""}">
                    ${isFavorite ? "♥ Added" : "♡ Add to Favorites"}
                </button>

            </div>
        `;

        card.querySelector(".favorite-btn").addEventListener(
            "click",
            event => {
                event.stopPropagation();
                toggleFavorite(movie);
            }
        );

        card.addEventListener("click", () => {
            showMovieDetails(movie);
        });

        movieGrid.appendChild(card);

    });
}



 // =====================================
 // 6. SEARCH MOVIES
 // =====================================

async function searchMovies() {

    const query = searchInput.value.trim();

    // Check empty input
    if (query === "") {
        currentGenre = "all";
        fetchMovies();
        return;
    }

    // Show loading message
    movieGrid.innerHTML = `
        <div class="loading-message">
            Searching for "${query}"...
        </div>
    `;

    try {

        // API request
        const url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.status_message || "Search request failed");
        }

        const data = await response.json();

        console.log("Search query:", query);
        console.log("Movies found:", data.results.length);

        // Reset genre filter
        currentGenre = "all";

        document.querySelectorAll(".genre-btn").forEach(btn => {
            btn.classList.toggle(
                "active",
                btn.dataset.genre === "all"
            );
        });

        // Display results
        if (data.results.length === 0) {

            movieGrid.innerHTML = `
                <div class="empty-message">
                    No movies found for "${query}".
                    Try another movie name.
                </div>
            `;

            return;
        }

        displayMovies(data.results);

    } catch (error) {

        console.error("Search error:", error);

        movieGrid.innerHTML = `
            <div class="error-message">
                Search failed: ${error.message}
            </div>
        `;
    }
}


// Search button click
searchBtn.addEventListener("click", searchMovies);


// Search using Enter key
searchInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        searchMovies();
    }

});


// =====================================
// 7. GENRE FILTER
// =====================================

genreFilters.addEventListener("click", event => {

    const button = event.target.closest(".genre-btn");

    if (!button) return;

    document.querySelectorAll(".genre-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    currentGenre = button.dataset.genre;

    const filteredMovies = currentGenre === "all"
        ? movies
        : movies.filter(movie =>
            movie.genre_ids.includes(Number(currentGenre))
        );

    displayMovies(filteredMovies);

});


// =====================================
// 8. SORT MOVIES
// =====================================

sortMovies.addEventListener("change", () => {

    let sortedMovies = [...movies];

    if (sortMovies.value === "rating") {

        sortedMovies.sort(
            (a, b) => b.vote_average - a.vote_average
        );

    } else if (sortMovies.value === "latest") {

        sortedMovies.sort(
            (a, b) =>
                new Date(b.release_date || 0) -
                new Date(a.release_date || 0)
        );

    }

    if (currentGenre !== "all") {

        sortedMovies = sortedMovies.filter(movie =>
            movie.genre_ids.includes(Number(currentGenre))
        );

    }

    displayMovies(sortedMovies);

});


// =====================================
// 9. FAVORITES
// =====================================

function toggleFavorite(movie) {

    const existingIndex = favorites.findIndex(
        fav => fav.id === movie.id
    );

    if (existingIndex !== -1) {

        favorites.splice(existingIndex, 1);

    } else {

        favorites.push(movie);

    }

    localStorage.setItem(
        "favorites",
        JSON.stringify(favorites)
    );

    displayMovies(
        currentGenre === "all"
            ? movies
            : movies.filter(movie =>
                movie.genre_ids.includes(Number(currentGenre))
            )
    );

    displayFavorites();

}


// =====================================
// 10. DISPLAY FAVORITES
// =====================================

function displayFavorites() {

    favoritesGrid.innerHTML = "";

    if (favorites.length === 0) {

        favoritesGrid.innerHTML = `
            <div class="empty-message">
                No favorite movies added yet.
            </div>
        `;

        return;
    }

    favorites.forEach(movie => {

        const poster = movie.poster_path
            ? IMAGE_URL + movie.poster_path
            : "https://placehold.co/300x450?text=No+Poster";

        const card = document.createElement("div");

        card.classList.add("movie-card");

        card.innerHTML = `
            <img
                src="${poster}"
                alt="${movie.title}"
                class="movie-poster"
            >

            <div class="movie-info">
                <h3>${movie.title}</h3>

                <div class="movie-meta">
                    <span class="movie-rating">
                        ⭐ ${movie.vote_average.toFixed(1)}
                    </span>
                </div>

                <button class="favorite-btn favorited">
                    ♥ Remove Favorite
                </button>
            </div>
        `;

        card.querySelector(".favorite-btn").addEventListener(
            "click",
            event => {
                event.stopPropagation();
                toggleFavorite(movie);
            }
        );

        card.addEventListener("click", () => {
            showMovieDetails(movie);
        });

        favoritesGrid.appendChild(card);

    });

}


// =====================================
// 11. MOVIE DETAILS MODAL
// =====================================

function showMovieDetails(movie) {

    const poster = movie.poster_path
        ? IMAGE_URL + movie.poster_path
        : "https://placehold.co/300x450?text=No+Poster";

    modalBody.innerHTML = `
        <img
            src="${poster}"
            alt="${movie.title}"
            style="width:150px; border-radius:10px; margin-bottom:20px;"
        >

        <h2>${movie.title}</h2>

        <p style="color:#ffc247; margin:10px 0;">
            ⭐ ${movie.vote_average.toFixed(1)} / 10
        </p>

        <p style="color:#aaa; margin-bottom:15px;">
            Release Date: ${movie.release_date || "N/A"}
        </p>

        <h3>Overview</h3>

        <p style="color:#ccc; margin-top:10px;">
            ${movie.overview || "No description available."}
        </p>
    `;

    movieModal.classList.add("show");

}

closeModal.addEventListener("click", () => {

    movieModal.classList.remove("show");

});

movieModal.addEventListener("click", event => {

    if (event.target === movieModal) {
        movieModal.classList.remove("show");
    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        movieModal.classList.remove("show");
    }

});


// =====================================
// 12. INITIALIZE APPLICATION
// =====================================

fetchMovies();
displayFavorites();
