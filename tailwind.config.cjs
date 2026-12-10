module.exports = {
  content: ['index.html', 'assets/app.js', 'assets/client.js', 'assets/workspace.js', 'assets/auth.js'],
  theme: {
    extend: {
      colors: {
        indigo: {
          50: '#edf6ee', 100: '#deeee2', 200: '#c5e1ce', 300: '#9ecbac', 400: '#6aab83',
          500: '#368c67', 600: '#1b7657', 700: '#146047', 800: '#154d3a', 900: '#143e31', 950: '#102e24'
        },
        slate: {
          50: '#f7faf7', 100: '#edf3ee', 200: '#dbe5de', 300: '#bfd0c4', 400: '#65796e',
          500: '#53675c', 600: '#445c50', 700: '#334d40', 800: '#253e32', 900: '#172e24', 950: '#10241c'
        }
      }
    }
  }
};
