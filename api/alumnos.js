const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
  ssl: { rejectUnauthorized: false }
});

module.exports = async (req, res) => {
  try {
    // 1. OBTENER TODOS LOS ALUMNOS (GET)
    if (req.method === "GET") {
      const { rows } = await pool.query("SELECT * FROM alumnos ORDER BY id ASC");
      return res.status(200).json(rows);
    }

    // 2. GUARDAR UN NUEVO ALUMNO (POST)
    if (req.method === "POST") {
      const { matricula, grupo, materia, nombre, apellido, sexo, puntosObtenidos, puntosMaximos } = req.body;

      const query = `
        INSERT INTO alumnos (matricula, grupo, materia, nombre, apellido, sexo, puntos_obtenidos, puntos_maximos)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
      `;
      const values = [matricula, grupo, materia, nombre, apellido, sexo, puntosObtenidos, puntosMaximos];
      const { rows } = await pool.query(query, values);

      return res.status(201).json(rows.at(0));
    }

    // 3. ELIMINAR UN ALUMNO O TODOS (DELETE)
    if (req.method === "DELETE") {
      const { matricula, borrarTodo } = req.query;

      if (borrarTodo === "true") {
        await pool.query("DELETE FROM alumnos");
        return res.status(200).json({ mensaje: "Todos los registros eliminados" });
      }

      if (matricula) {
        await pool.query("DELETE FROM alumnos WHERE matricula = $1", [matricula]);
        return res.status(200).json({ mensaje: "Alumno eliminado" });
      }
    }

    return res.status(405).json({ error: "Método no permitido" });
  } catch (error) {
    // Código 23505 en PostgreSQL significa llave única duplicada (matrícula repetida)
    if (error.code === "23505") {
      return res.status(400).json({ error: "Esa matrícula ya está registrada en la base de datos." });
    }
    return res.status(500).json({ error: error.message });
  }
};
