from flask import Flask, jsonify, render_template

app = Flask(__name__)


@app.get('/')
def home():
    return render_template('index.html')


@app.get('/api/health')
def health():
    return jsonify({'status': 'ok', 'app': 'AirSA'})


if __name__ == '__main__':
    app.run(debug=True)
