const express = require('express');
const natural = require('natural');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
const port = 3000;

const TMDB_API_KEY = '5b6905ce91f177f6062938eba2d2a17b';

app.use(express.static('public'));

app.get('/search', async (req, res) => {
  const query = req.query.query;
  if (!query) return res.status(400).json({ error: "Missing query" });

  try {
    const apiURL = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(query)}&api_key=${TMDB_API_KEY}`;
    const response = await fetch(apiURL);
    const data = await response.json();

    const tfidf = new natural.TfIdf();
    const movies = data.results.map(movie => ({
      title: movie.title,
      plot: movie.overview || "No description available.",
      poster: movie.poster_path
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : 'https://via.placeholder.com/500x750?text=No+Image'
    }));

    // Add documents
    movies.forEach(m => tfidf.addDocument(m.plot));

    // Compute scores
    movies.forEach((movie, index) => {
      let score = 0;
      tfidf.listTerms(index).forEach(term => {
        score += term.tfidf;
      });
      movie.score = score/250;
    });

    res.json(movies);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
