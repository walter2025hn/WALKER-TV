-- Permite a cada usuario autenticado consultar únicamente su propio registro
-- para que el panel pueda comprobar si pertenece a admin_users.
-- No permite listar ni modificar otros administradores.

CREATE POLICY "admin_users_select_own"
ON public.admin_users
FOR SELECT
TO authenticated
USING (user_id = (SELECT auth.uid()));
