export const userActivationTemplate = (context: {
  name: string;
  url: string;
}): string => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Confirmação de Conta</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
            .button { display: inline-block; padding: 10px 20px; background-color: #E0234E; color: #fff; text-decoration: none; border-radius: 3px; }
            .footer { margin-top: 20px; font-size: 0.8em; color: #777; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>Olá, ${context.name}!</h1>
            <p>Bem-vindo ao Golden Tiger! Estamos muito felizes em ter você conosco.</p>
            <p>Para começar a jogar, por favor, clique no botão abaixo para ativar sua conta:</p>
            <p><a href="${context.url}" class="button" style="color: #fff;">Ativar Minha Conta</a></p>
            <p>Se o botão não funcionar, copie e cole o seguinte link no seu navegador:</p>
            <p>${context.url}</p>
            <p class="footer">Se você não se registrou, por favor ignore este e-mail.</p>
        </div>
    </body>
    </html>
  `;
};
