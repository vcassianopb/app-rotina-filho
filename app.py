import os
from datetime import datetime
from dotenv import load_dotenv
from flask import Flask, render_template, request, jsonify
from supabase import create_client, Client

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(url, key)

app = Flask(__name__)

@app.route('/')
def index():
    data_selecionada = request.args.get('data', datetime.now().strftime('%Y-%m-%d'))
    res_cat = supabase.table('categorias').select("*").execute()
    
    # Busca registros do dia
    res_reg = supabase.table('registros').select("*, categorias(nome)")\
        .gte('criado_em', f"{data_selecionada}T00:00:00")\
        .lte('criado_em', f"{data_selecionada}T23:59:59")\
        .order('criado_em', desc=True).execute()
    
    # Busca eventos futuros
    res_eve = supabase.table('eventos').select("*").order('data_evento', desc=False).execute()
    
    return render_template('index.html', 
                           categorias=res_cat.data, 
                           registros=res_reg.data, 
                           eventos=res_eve.data,
                           data_atual=data_selecionada)

@app.route('/registrar', methods=['POST'])
def registrar():
    supabase.table('registros').insert(request.json).execute()
    return jsonify({"status": "sucesso"})

@app.route('/evento', methods=['POST', 'DELETE', 'PUT'])
def gerenciar_evento():
    id_eve = request.args.get('id')
    if request.method == 'POST':
        supabase.table('eventos').insert(request.json).execute()
    elif request.method == 'PUT':
        supabase.table('eventos').update(request.json).eq('id', id_eve).execute()
    elif request.method == 'DELETE':
        supabase.table('eventos').delete().eq('id', id_eve).execute()
    return jsonify({"status": "ok"})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)