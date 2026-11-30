// Show the current year in the footer
document.getElementById("year").textContent = new Date().getFullYear();

// Fade each image in once it has finished loading
const images = document.querySelectorAll(".gallery img");

images.forEach(function (img) {
  if (img.complete) {
    img.classList.add("loaded");
  } else {
    img.addEventListener("load", function () {
      img.classList.add("loaded");
    });
  }
});

// Back to top button
document.getElementById("top-btn").addEventListener("click", function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
});
